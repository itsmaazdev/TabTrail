import type {
  ActionRecord,
  ActionStatus,
  ActionType,
  HistoryNode,
  Tab,
  TabHistory,
} from '../types/engine';
import type {
  BrowserEngineState,
  ConsistencyReport,
  CycleDirection,
  CycleMode,
  EngineAction,
  EngineDispatchResult,
  FaultType,
  TabTarget,
} from './contract';
import { runConsistencyChecks } from './invariants';
import { NEW_TAB_TITLE, NEW_TAB_URL, normalizeUrl } from './urlValidator';

export function tabLabel(tabId: string): string {
  const match = /^tab_(\d+)$/.exec(tabId);
  return match ? `Tab ${match[1]}` : tabId;
}

function getTab(state: BrowserEngineState, tabId: string): Tab | undefined {
  return state.tabs.find((tab) => tab.id === tabId);
}

export function activeTabOf(state: BrowserEngineState): Tab | undefined {
  return getTab(state, state.activeTabId);
}

function currentPageOf(tab: Tab | undefined): HistoryNode | null {
  if (!tab || !tab.history.currentId) return null;
  return tab.history.nodes[tab.history.currentId] ?? null;
}

/** Walks a tab chain from head, guarding against injected cycles. */
export function readHistoryChain(history: TabHistory): HistoryNode[] {
  const chain: HistoryNode[] = [];
  const seen = new Set<string>();
  let cursor = history.headId;
  while (cursor) {
    if (seen.has(cursor)) break;
    const node: HistoryNode | undefined = history.nodes[cursor];
    if (!node) break;
    seen.add(cursor);
    chain.push(node);
    cursor = node.nextId;
  }
  return chain;
}

interface TabShell {
  tab: Tab;
  nextTabCounter: number;
  nextNodeCounter: number;
}

function buildTab(
  tabCounter: number,
  nodeCounter: number,
  page: { url: string; title: string },
  existingTabs: Tab[],
): TabShell {
  let tabNumber = tabCounter;
  while (existingTabs.some((tab) => tab.id === `tab_${tabNumber}`)) tabNumber += 1;

  const usedNodes = new Set(
    existingTabs.flatMap((tab) => Object.keys(tab.history.nodes)),
  );
  let nodeNumber = nodeCounter;
  while (usedNodes.has(`node_${nodeNumber}`)) nodeNumber += 1;

  const node: HistoryNode = {
    id: `node_${nodeNumber}`,
    url: page.url,
    title: page.title,
    visitedAt: Date.now(),
    prevId: null,
    nextId: null,
  };

  return {
    tab: {
      id: `tab_${tabNumber}`,
      createdAt: Date.now(),
      history: {
        nodes: { [node.id]: node },
        headId: node.id,
        tailId: node.id,
        currentId: node.id,
      },
    },
    nextTabCounter: tabNumber + 1,
    nextNodeCounter: nodeNumber + 1,
  };
}

export function createInitialState(): BrowserEngineState {
  const shell = buildTab(1, 1, { url: NEW_TAB_URL, title: NEW_TAB_TITLE }, []);
  const base: Omit<BrowserEngineState, 'lastReport'> = {
    tabs: [shell.tab],
    activeTabId: shell.tab.id,
    mruOrder: [shell.tab.id],
    actionLog: [],
    seqCounter: 0,
    nextIds: { tab: shell.nextTabCounter, node: shell.nextNodeCounter },
    lastError: null,
  };
  return { ...base, lastReport: runConsistencyChecks(base) };
}

interface Completion {
  state: BrowserEngineState;
  /** Action type written to the log. */
  actionType: ActionType;
  /** Action type reported to the consistency engine (OK actions only). */
  appliedActionType?: ActionType;
  status: ActionStatus;
  message: string;
  tabId: string | null;
  truncatedCount?: number;
  payload?: string | null;
  lastError?: string | null;
}

/**
 * Appends exactly one log record and runs all six invariants. Every action
 * (including BLOCKED and ERROR) flows through here.
 */
function complete(input: Completion): EngineDispatchResult {
  const appliedType =
    input.status === 'OK' ? (input.appliedActionType ?? input.actionType) : undefined;
  const report: ConsistencyReport = runConsistencyChecks(input.state, appliedType);

  const record: ActionRecord = {
    seq: input.state.seqCounter + 1,
    timestamp: Date.now(),
    actionType: input.actionType,
    tabId: input.tabId,
    payload: input.payload ?? null,
    status: input.status,
    message: input.message,
    truncatedCount: input.truncatedCount ?? 0,
    invariantSummary: {
      total: report.total,
      passed: report.passedCount,
      failed: report.failedCount,
      failedIds: report.failures.map((failure) => failure.id),
    },
  };

  const lastError =
    input.lastError !== undefined
      ? input.lastError
      : input.status === 'ERROR'
        ? input.message
        : null;

  const state: BrowserEngineState = {
    ...input.state,
    seqCounter: record.seq,
    actionLog: [...input.state.actionLog, record],
    lastError,
    lastReport: report,
  };

  return {
    state,
    status: input.status,
    message: input.message,
    actionType: input.actionType,
    tabId: input.tabId,
    truncatedCount: record.truncatedCount,
    lastError,
    record,
    report,
  };
}

function visitAction(state: BrowserEngineState, rawUrl: string): EngineDispatchResult {
  const tab = activeTabOf(state);
  if (!tab) {
    return complete({
      state,
      actionType: 'VISIT',
      status: 'ERROR',
      message: 'No active tab to visit from',
      tabId: state.activeTabId,
      payload: rawUrl,
    });
  }

  const validated = normalizeUrl(rawUrl);
  if (!validated.ok) {
    return complete({
      state,
      actionType: 'VISIT',
      status: 'ERROR',
      message: `Invalid URL: ${validated.error}`,
      tabId: tab.id,
      payload: rawUrl,
      lastError: validated.error,
    });
  }

  const page = currentPageOf(tab);
  if (page && page.url === validated.url) {
    return complete({
      state,
      actionType: 'RELOAD',
      appliedActionType: 'RELOAD',
      status: 'OK',
      message: `Reloaded "${page.title}" — same URL, no duplicate node`,
      tabId: tab.id,
      payload: validated.url,
      lastError: null,
    });
  }

  const { history } = tab;
  const nodes = { ...history.nodes };
  const current = history.currentId ? nodes[history.currentId] : undefined;
  let truncatedCount = 0;

  if (current) {
    // Delete every forward node in O(forward) steps; the rest stays O(1).
    const forwardIds: string[] = [];
    const seen = new Set<string>();
    let cursor = current.nextId;
    while (cursor && !seen.has(cursor)) {
      seen.add(cursor);
      const forward: HistoryNode | undefined = nodes[cursor];
      if (!forward) break;
      forwardIds.push(cursor);
      cursor = forward.nextId;
    }
    for (const id of forwardIds) {
      delete nodes[id];
      truncatedCount += 1;
    }
    if (truncatedCount > 0) {
      nodes[current.id] = { ...current, nextId: null };
    }
  }

  const node: HistoryNode = {
    id: `node_${state.nextIds.node}`,
    url: validated.url,
    title: validated.title,
    visitedAt: Date.now(),
    prevId: current ? current.id : null,
    nextId: null,
  };
  nodes[node.id] = node;
  if (current) {
    nodes[current.id] = { ...nodes[current.id], nextId: node.id };
  }

  const headId = current ? (history.headId ?? current.id) : node.id;
  const nextHistory: TabHistory = {
    nodes,
    headId,
    tailId: node.id,
    currentId: node.id,
  };
  const tabs = state.tabs.map((item) =>
    item.id === tab.id ? { ...item, history: nextHistory } : item,
  );

  const message =
    truncatedCount > 0
      ? `Visited "${validated.title}" — ${truncatedCount} forward ${
          truncatedCount === 1 ? 'entry' : 'entries'
        } removed`
      : `Visited "${validated.title}"`;

  return complete({
    state: { ...state, tabs, nextIds: { ...state.nextIds, node: state.nextIds.node + 1 } },
    actionType: 'VISIT',
    appliedActionType: 'VISIT',
    status: 'OK',
    message,
    tabId: tab.id,
    truncatedCount,
    payload: validated.url,
    lastError: null,
  });
}

function moveHistory(
  state: BrowserEngineState,
  direction: 'BACK' | 'FORWARD',
): EngineDispatchResult {
  const tab = activeTabOf(state);
  if (!tab) {
    return complete({
      state,
      actionType: direction,
      status: 'ERROR',
      message: 'No active tab',
      tabId: state.activeTabId,
    });
  }

  const page = currentPageOf(tab);
  const neighborId = page ? (direction === 'BACK' ? page.prevId : page.nextId) : null;

  if (!page || !neighborId) {
    return complete({
      state,
      actionType: direction,
      status: 'BLOCKED',
      message:
        direction === 'BACK' ? 'Already at start of history' : 'No forward history available',
      tabId: tab.id,
      payload: direction,
      lastError: null,
    });
  }

  const neighbor: HistoryNode | undefined = tab.history.nodes[neighborId];
  if (!neighbor) {
    return complete({
      state,
      actionType: direction,
      status: 'BLOCKED',
      message:
        direction === 'BACK'
          ? 'Previous history entry is missing from the tab'
          : 'Forward history entry is missing from the tab',
      tabId: tab.id,
      payload: direction,
      lastError: null,
    });
  }

  const tabs = state.tabs.map((item) =>
    item.id === tab.id
      ? { ...item, history: { ...item.history, currentId: neighbor.id } }
      : item,
  );

  return complete({
    state: { ...state, tabs },
    actionType: direction,
    status: 'OK',
    message: `${direction === 'BACK' ? 'Back' : 'Forward'}: "${page.title}" → "${neighbor.title}"`,
    tabId: tab.id,
    payload: neighbor.url,
    lastError: null,
  });
}

function openTabAction(state: BrowserEngineState, initialUrl = NEW_TAB_URL): EngineDispatchResult {
  const validated = normalizeUrl(initialUrl);
  if (!validated.ok) {
    return complete({
      state,
      actionType: 'OPEN_TAB',
      status: 'ERROR',
      message: `Cannot open tab: ${validated.error}`,
      tabId: state.activeTabId,
      payload: initialUrl,
      lastError: validated.error,
    });
  }

  const shell = buildTab(state.nextIds.tab, state.nextIds.node, validated, state.tabs);
  const nextState: BrowserEngineState = {
    ...state,
    tabs: [...state.tabs, shell.tab],
    activeTabId: shell.tab.id,
    mruOrder: [shell.tab.id, ...state.mruOrder.filter((id) => id !== shell.tab.id)],
    nextIds: { tab: shell.nextTabCounter, node: shell.nextNodeCounter },
  };

  return complete({
    state: nextState,
    actionType: 'OPEN_TAB',
    appliedActionType: 'OPEN_TAB',
    status: 'OK',
    message: `Opened ${tabLabel(shell.tab.id)} at "${validated.title}"`,
    tabId: shell.tab.id,
    payload: validated.url,
    lastError: null,
  });
}

type TargetResolution =
  | { ok: true; tab: Tab }
  | { ok: false; error: string };

function resolveTarget(
  state: BrowserEngineState,
  target: TabTarget | undefined,
  fallbackToActive: boolean,
): TargetResolution {
  if (target?.tabIndex !== undefined) {
    if (!Number.isInteger(target.tabIndex) || target.tabIndex < 1) {
      return { ok: false, error: `Tab index ${target.tabIndex} must be 1 or greater` };
    }
    const tab = state.tabs[target.tabIndex - 1];
    return tab
      ? { ok: true, tab }
      : {
          ok: false,
          error: `Tab index ${target.tabIndex} does not exist (${state.tabs.length} tab(s) open)`,
        };
  }

  if (target?.tabId) {
    const tab = getTab(state, target.tabId);
    return tab ? { ok: true, tab } : { ok: false, error: `Tab "${target.tabId}" does not exist` };
  }

  if (!fallbackToActive) return { ok: false, error: 'No target tab provided' };
  const active = activeTabOf(state);
  return active ? { ok: true, tab: active } : { ok: false, error: 'No active tab' };
}

function switchTabAction(state: BrowserEngineState, target: TabTarget | undefined): EngineDispatchResult {
  const resolved = resolveTarget(state, target, false);
  if (!resolved.ok) {
    return complete({
      state,
      actionType: 'SWITCH_TAB',
      status: 'ERROR',
      message: resolved.error,
      tabId: target?.tabId ?? state.activeTabId,
      payload: target?.tabId ?? String(target?.tabIndex ?? ''),
    });
  }

  const tab = resolved.tab;
  const nextState: BrowserEngineState = {
    ...state,
    activeTabId: tab.id,
    mruOrder: [tab.id, ...state.mruOrder.filter((id) => id !== tab.id)],
  };

  return complete({
    state: nextState,
    actionType: 'SWITCH_TAB',
    appliedActionType: 'SWITCH_TAB',
    status: 'OK',
    message:
      state.activeTabId === tab.id
        ? `Already on ${tabLabel(tab.id)} — moved to the front of MRU order`
        : `Switched to ${tabLabel(tab.id)}`,
    tabId: tab.id,
    payload: tab.id,
    lastError: null,
  });
}

function cycleTabAction(
  state: BrowserEngineState,
  direction: CycleDirection,
  mode: CycleMode,
): EngineDispatchResult {
  if (state.tabs.length <= 1) {
    return complete({
      state,
      actionType: 'CYCLE_TAB',
      status: 'BLOCKED',
      message: 'Only one tab open — cycling is a no-op',
      tabId: state.activeTabId,
      payload: `${direction}/${mode}`,
      lastError: null,
    });
  }

  let targetId: string | undefined;
  if (mode === 'LINEAR') {
    const index = state.tabs.findIndex((tab) => tab.id === state.activeTabId);
    const length = state.tabs.length;
    const nextIndex =
      direction === 'NEXT' ? (index + 1) % length : (index - 1 + length) % length;
    targetId = state.tabs[nextIndex]?.id;
  } else {
    const order = state.mruOrder.filter((id) => state.tabs.some((tab) => tab.id === id));
    const index = order.indexOf(state.activeTabId);
    if (index !== -1 && order.length > 1) {
      const nextIndex =
        direction === 'NEXT' ? (index + 1) % order.length : (index - 1 + order.length) % order.length;
      targetId = order[nextIndex];
    }
  }

  if (!targetId) {
    return complete({
      state,
      actionType: 'CYCLE_TAB',
      status: 'BLOCKED',
      message: 'No cycle target available',
      tabId: state.activeTabId,
      payload: `${direction}/${mode}`,
      lastError: null,
    });
  }

  const nextState: BrowserEngineState = {
    ...state,
    activeTabId: targetId,
    mruOrder: [targetId, ...state.mruOrder.filter((id) => id !== targetId)],
  };

  return complete({
    state: nextState,
    actionType: 'CYCLE_TAB',
    appliedActionType: 'CYCLE_TAB',
    status: 'OK',
    message: `Cycled ${direction} (${mode.toLowerCase()}) to ${tabLabel(targetId)}`,
    tabId: targetId,
    payload: `${direction}/${mode}`,
    lastError: null,
  });
}

function closeTabAction(state: BrowserEngineState, target: TabTarget | undefined): EngineDispatchResult {
  const resolved = resolveTarget(state, target, true);
  if (!resolved.ok) {
    return complete({
      state,
      actionType: 'CLOSE_TAB',
      status: 'ERROR',
      message: resolved.error,
      tabId: state.activeTabId,
      payload: target?.tabId ?? String(target?.tabIndex ?? ''),
    });
  }

  const tab = resolved.tab;
  const remaining = state.tabs.filter((item) => item.id !== tab.id);

  if (remaining.length === 0) {
    const shell = buildTab(state.nextIds.tab, state.nextIds.node, {
      url: NEW_TAB_URL,
      title: NEW_TAB_TITLE,
    }, state.tabs);

    return complete({
      state: {
        ...state,
        tabs: [shell.tab],
        activeTabId: shell.tab.id,
        mruOrder: [shell.tab.id],
        nextIds: { tab: shell.nextTabCounter, node: shell.nextNodeCounter },
      },
      actionType: 'CLOSE_TAB',
      appliedActionType: 'CLOSE_TAB',
      status: 'OK',
      message: `Closed the last tab — opened a fresh ${tabLabel(shell.tab.id)}`,
      tabId: shell.tab.id,
      payload: tab.id,
      lastError: null,
    });
  }

  const remainingMru = state.mruOrder.filter(
    (id) => id !== tab.id && remaining.some((item) => item.id === id),
  );
  const nextTabId = remainingMru[0] ?? remaining[0].id;
  const mruOrder = [nextTabId, ...remainingMru.filter((id) => id !== nextTabId)];

  return complete({
    state: { ...state, tabs: remaining, activeTabId: nextTabId, mruOrder },
    actionType: 'CLOSE_TAB',
    appliedActionType: 'CLOSE_TAB',
    status: 'OK',
    message: `Closed ${tabLabel(tab.id)} — ${tabLabel(nextTabId)} is now active`,
    tabId: nextTabId,
    payload: tab.id,
    lastError: null,
  });
}

function injectFaultAction(state: BrowserEngineState, fault: FaultType): EngineDispatchResult {
  const tab = activeTabOf(state);
  if (!tab) {
    return complete({
      state,
      actionType: 'INJECT_FAULT',
      status: 'ERROR',
      message: 'No active tab available for fault injection',
      tabId: state.activeTabId,
      payload: fault,
    });
  }

  if (fault === 'INVALID_ACTIVE_TAB') {
    const missingId = `${tab.id}_missing`;
    return complete({
      state: { ...state, activeTabId: missingId },
      actionType: 'INJECT_FAULT',
      appliedActionType: 'INJECT_FAULT',
      status: 'OK',
      message: `Injected INVALID_ACTIVE_TAB — activeTabId now points at "${missingId}"`,
      tabId: tab.id,
      payload: fault,
      lastError: null,
    });
  }

  if (fault === 'ORPHAN_NODE') {
    const nodeId = `node_${state.nextIds.node}`;
    const orphan: HistoryNode = {
      id: nodeId,
      url: 'about:blank',
      title: 'Orphan node',
      visitedAt: Date.now(),
      prevId: null,
      nextId: null,
    };
    const tabs = state.tabs.map((item) =>
      item.id === tab.id
        ? {
            ...item,
            history: {
              ...item.history,
              nodes: { ...item.history.nodes, [nodeId]: orphan },
            },
          }
        : item,
    );

    return complete({
      state: { ...state, tabs, nextIds: { ...state.nextIds, node: state.nextIds.node + 1 } },
      actionType: 'INJECT_FAULT',
      appliedActionType: 'INJECT_FAULT',
      status: 'OK',
      message: `Injected ORPHAN_NODE — "${nodeId}" is unreachable from head`,
      tabId: tab.id,
      payload: fault,
      lastError: null,
    });
  }

  const chain = readHistoryChain(tab.history);
  const tailNode = chain[chain.length - 1];
  if (!tailNode) {
    return complete({
      state,
      actionType: 'INJECT_FAULT',
      status: 'ERROR',
      message: 'Cannot break a previous link on an empty tab',
      tabId: tab.id,
      payload: fault,
    });
  }

  const nodes = { ...tab.history.nodes };
  if (chain.length >= 2) {
    nodes[tailNode.id] = { ...tailNode, prevId: null };
  } else {
    // One-node chains have no separate predecessor; a dangling prev pointer is
    // the only way to break the link, and it also trips pointer validity.
    nodes[tailNode.id] = { ...tailNode, prevId: `${tailNode.id}_missing` };
  }
  const tabs = state.tabs.map((item) =>
    item.id === tab.id ? { ...item, history: { ...item.history, nodes } } : item,
  );

  return complete({
    state: { ...state, tabs },
    actionType: 'INJECT_FAULT',
    appliedActionType: 'INJECT_FAULT',
    status: 'OK',
    message: `Injected BROKEN_PREV_LINK — "${tailNode.id}" has no valid predecessor`,
    tabId: tab.id,
    payload: fault,
    lastError: null,
  });
}

interface HistoryRepair {
  history: TabHistory;
  repairs: number;
  nextNodeCounter: number;
}

function rebuildHistory(history: TabHistory, nodeCounter: number): HistoryRepair {
  const nodes = { ...history.nodes };
  let repairs = 0;
  const chain: string[] = [];
  const seen = new Set<string>();
  let cursor = history.headId;

  while (cursor) {
    if (seen.has(cursor)) {
      repairs += 1;
      break;
    }
    const node: HistoryNode | undefined = nodes[cursor];
    if (!node) {
      repairs += 1;
      break;
    }
    seen.add(cursor);
    chain.push(cursor);
    cursor = node.nextId;
  }

  if (chain.length === 0 && Object.keys(nodes).length > 0) {
    const ordered = Object.values(nodes)
      .sort((a, b) => a.visitedAt - b.visitedAt || a.id.localeCompare(b.id))
      .map((node) => node.id);
    chain.push(...ordered);
    repairs += 1;
  }

  const survivors = new Set(chain);
  for (const id of Object.keys(nodes)) {
    if (!survivors.has(id)) {
      delete nodes[id];
      repairs += 1;
    }
  }

  let nextNodeCounter = nodeCounter;
  if (chain.length === 0) {
    let nodeId = `node_${nextNodeCounter}`;
    while (nodes[nodeId]) {
      nextNodeCounter += 1;
      nodeId = `node_${nextNodeCounter}`;
    }
    nodes[nodeId] = {
      id: nodeId,
      url: NEW_TAB_URL,
      title: NEW_TAB_TITLE,
      visitedAt: Date.now(),
      prevId: null,
      nextId: null,
    };
    chain.push(nodeId);
    nextNodeCounter += 1;
    repairs += 1;
  }

  chain.forEach((id, index) => {
    const node = nodes[id];
    if (!node) return;
    const prevId = index > 0 ? chain[index - 1] : null;
    const nextId = index < chain.length - 1 ? chain[index + 1] : null;
    if (node.prevId !== prevId || node.nextId !== nextId) {
      nodes[id] = { ...node, prevId, nextId };
      repairs += 1;
    }
  });

  const currentId =
    history.currentId && survivors.has(history.currentId)
      ? history.currentId
      : (chain[chain.length - 1] ?? null);
  if (currentId !== history.currentId) repairs += 1;

  return {
    history: {
      nodes,
      headId: chain[0] ?? null,
      tailId: chain[chain.length - 1] ?? null,
      currentId,
    },
    repairs,
    nextNodeCounter,
  };
}

function repairStateAction(state: BrowserEngineState): EngineDispatchResult {
  let repairs = 0;

  const seenTabIds = new Set<string>();
  const uniqueTabs: Tab[] = [];
  for (const tab of state.tabs) {
    if (seenTabIds.has(tab.id)) {
      repairs += 1;
      continue;
    }
    seenTabIds.add(tab.id);
    uniqueTabs.push(tab);
  }

  let nodeCounter = state.nextIds.node;
  let tabs = uniqueTabs.map((tab) => {
    const repaired = rebuildHistory(tab.history, nodeCounter);
    nodeCounter = repaired.nextNodeCounter;
    repairs += repaired.repairs;
    return repaired.repairs > 0 ? { ...tab, history: repaired.history } : tab;
  });

  if (tabs.length === 0) {
    const shell = buildTab(state.nextIds.tab, nodeCounter, {
      url: NEW_TAB_URL,
      title: NEW_TAB_TITLE,
    }, tabs);
    tabs = [shell.tab];
    nodeCounter = shell.nextNodeCounter;
    repairs += 1;
  }

  let activeTabId = state.activeTabId;
  if (!tabs.some((tab) => tab.id === activeTabId)) {
    activeTabId = tabs[0].id;
    repairs += 1;
  }

  const validIds = new Set(tabs.map((tab) => tab.id));
  const rebuiltMru: string[] = [];
  for (const id of state.mruOrder) {
    if (!validIds.has(id) || rebuiltMru.includes(id)) {
      repairs += 1;
      continue;
    }
    rebuiltMru.push(id);
  }
  for (const tab of tabs) {
    if (!rebuiltMru.includes(tab.id)) {
      rebuiltMru.push(tab.id);
      repairs += 1;
    }
  }
  const mruOrder = [activeTabId, ...rebuiltMru.filter((id) => id !== activeTabId)];
  if (
    mruOrder.length !== state.mruOrder.length ||
    mruOrder.some((id, index) => state.mruOrder[index] !== id)
  ) {
    repairs += 1;
  }

  let logAdjusted = false;
  const actionLog = state.actionLog.map((record, index) => {
    if (record.seq === index + 1) return record;
    logAdjusted = true;
    return { ...record, seq: index + 1 };
  });
  if (logAdjusted) repairs += 1;

  let maxTabNumber = 0;
  for (const tab of tabs) {
    const match = /^tab_(\d+)$/.exec(tab.id);
    if (match?.[1]) maxTabNumber = Math.max(maxTabNumber, Number(match[1]));
  }
  const nextTabCounter = Math.max(state.nextIds.tab, maxTabNumber + 1);

  let maxNodeNumber = 0;
  for (const tab of tabs) {
    for (const id of Object.keys(tab.history.nodes)) {
      const match = /^node_(\d+)$/.exec(id);
      if (match?.[1]) maxNodeNumber = Math.max(maxNodeNumber, Number(match[1]));
    }
  }
  const nextNodeCounter = Math.max(nodeCounter, maxNodeNumber + 1);

  return complete({
    state: {
      ...state,
      tabs,
      activeTabId,
      mruOrder,
      actionLog,
      seqCounter: actionLog.length,
      nextIds: { tab: nextTabCounter, node: nextNodeCounter },
      lastError: null,
    },
    actionType: 'REPAIR',
    appliedActionType: 'REPAIR',
    status: 'OK',
    message:
      repairs === 0
        ? 'State was already consistent — nothing to repair'
        : `Repaired state — ${repairs} issue${repairs === 1 ? '' : 's'} resolved`,
    tabId: activeTabId,
    payload: String(repairs),
    lastError: null,
  });
}

function resetAction(state: BrowserEngineState): EngineDispatchResult {
  const shell = buildTab(state.nextIds.tab, state.nextIds.node, {
    url: NEW_TAB_URL,
    title: NEW_TAB_TITLE,
  }, []);

  return complete({
    state: {
      tabs: [shell.tab],
      activeTabId: shell.tab.id,
      mruOrder: [shell.tab.id],
      actionLog: [],
      seqCounter: 0,
      nextIds: { tab: shell.nextTabCounter, node: shell.nextNodeCounter },
      lastError: null,
      lastReport: state.lastReport,
    },
    actionType: 'RESET',
    appliedActionType: 'RESET',
    status: 'OK',
    message: 'Reset to a clean session with one New Tab',
    tabId: shell.tab.id,
    payload: null,
    lastError: null,
  });
}

/** Pure dispatch: never mutates the supplied state. */
export function dispatchEngineAction(
  state: BrowserEngineState,
  action: EngineAction,
): EngineDispatchResult {
  switch (action.type) {
    case 'VISIT':
      return visitAction(state, action.url);
    case 'BACK':
      return moveHistory(state, 'BACK');
    case 'FORWARD':
      return moveHistory(state, 'FORWARD');
    case 'OPEN_TAB':
      return openTabAction(state, action.url ?? NEW_TAB_URL);
    case 'SWITCH_TAB':
      return switchTabAction(state, { tabId: action.tabId, tabIndex: action.tabIndex });
    case 'CYCLE_TAB':
      return cycleTabAction(state, action.direction, action.mode);
    case 'CLOSE_TAB':
      return closeTabAction(state, { tabId: action.tabId, tabIndex: action.tabIndex });
    case 'INJECT_FAULT':
      return injectFaultAction(state, action.fault);
    case 'REPAIR_STATE':
      return repairStateAction(state);
    case 'RESET':
      return resetAction(state);
  }
}
