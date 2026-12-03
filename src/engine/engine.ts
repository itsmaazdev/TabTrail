import type {
  ActionRecord,
  ActionResult,
  ActionStatus,
  ActionType,
  EngineState,
  HistoryNode,
  Tab,
  TabHistory,
} from '../types/engine';
import { checkInvariants, summarizeInvariants } from './invariants';
import { normalizeUrl } from './url';

export const DEFAULT_PAGE = 'about:newtab';

export type FaultType = 'ORPHAN_NODE' | 'DANGLING_ACTIVE' | 'CYCLE';

/** Builds the initial page descriptor for `about:newtab`. */
export function newTabPage(): { url: string; title: string } {
  return { url: DEFAULT_PAGE, title: 'New Tab' };
}

export function tabLabel(tabId: string): string {
  const match = /^tab_(\d+)$/.exec(tabId);
  return match ? `Tab ${match[1]}` : tabId;
}

export function getTab(state: EngineState, tabId: string | null | undefined): Tab | undefined {
  if (!tabId) return undefined;
  return state.tabs.find((tab) => tab.id === tabId);
}

export function getActiveTab(state: EngineState): Tab | undefined {
  return getTab(state, state.activeTabId);
}

/** Walks the node map from head to tail, guarding against injected cycles. */
export function historyChain(history: TabHistory): HistoryNode[] {
  const chain: HistoryNode[] = [];
  const seen = new Set<string>();
  let cursor = history.headId;
  while (cursor) {
    if (seen.has(cursor)) break;
    const node = history.nodes[cursor];
    if (!node) break;
    seen.add(cursor);
    chain.push(node);
    cursor = node.nextId;
  }
  return chain;
}

export function currentPage(tab: Tab | undefined): HistoryNode | null {
  if (!tab || !tab.history.currentId) return null;
  return tab.history.nodes[tab.history.currentId] ?? null;
}

export function canGoBack(tab: Tab | undefined): boolean {
  const page = currentPage(tab);
  return Boolean(page?.prevId && tab?.history.nodes[page.prevId]);
}

export function canGoForward(tab: Tab | undefined): boolean {
  const page = currentPage(tab);
  return Boolean(page?.nextId && tab?.history.nodes[page.nextId]);
}

interface TabShell {
  tab: Tab;
  nextTabNumber: number;
  nextNodeNumber: number;
}

function buildTab(
  tabNumber: number,
  nodeNumber: number,
  page: { url: string; title: string },
  existingTabs: Tab[],
): TabShell {
  let number = tabNumber;
  while (existingTabs.some((tab) => tab.id === `tab_${number}`)) number += 1;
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
      id: `tab_${number}`,
      createdAt: Date.now(),
      history: {
        nodes: { [node.id]: node },
        headId: node.id,
        tailId: node.id,
        currentId: node.id,
      },
    },
    nextTabNumber: number + 1,
    nextNodeNumber: nodeNumber + 1,
  };
}

interface FinalizeInput {
  state: EngineState;
  actionType: ActionType;
  status: ActionStatus;
  message: string;
  tabId: string | null;
  truncatedCount?: number;
  payload?: string | null;
}

/**
 * Appends exactly one log record, then runs the consistency engine. Every
 * action — including blocked and failed ones — flows through here.
 */
function finalize(input: FinalizeInput): ActionResult {
  const invariants = checkInvariants(input.state, {
    actionType: input.actionType,
    status: input.status,
  });
  const record: ActionRecord = {
    seq: input.state.seqCounter + 1,
    timestamp: Date.now(),
    actionType: input.actionType,
    tabId: input.tabId,
    payload: input.payload ?? null,
    status: input.status,
    message: input.message,
    truncatedCount: input.truncatedCount ?? 0,
    invariantSummary: summarizeInvariants(invariants),
  };
  return {
    state: {
      ...input.state,
      seqCounter: record.seq,
      actionLog: [...input.state.actionLog, record],
    },
    record,
    status: input.status,
    message: input.message,
    tabId: input.tabId,
    truncatedCount: record.truncatedCount,
    invariants,
  };
}

export function createInitialState(): EngineState {
  const shell = buildTab(1, 1, newTabPage(), []);
  return {
    tabs: [shell.tab],
    activeTabId: shell.tab.id,
    mruOrder: [shell.tab.id],
    actionLog: [],
    seqCounter: 0,
    nextIds: { tab: shell.nextTabNumber, node: shell.nextNodeNumber },
  };
}

function appendToHistory(
  history: TabHistory,
  page: { url: string; title: string },
  nodeNumber: number,
): { history: TabHistory; truncatedCount: number; nextNodeNumber: number } {
  const nodes = { ...history.nodes };
  const current = history.currentId ? nodes[history.currentId] : undefined;
  let truncatedCount = 0;

  // A pristine New Tab / Blank Page root is replaced in place, so the first
  // real visit starts the chain at that page instead of appending after it.
  if (
    current &&
    current.prevId === null &&
    current.nextId === null &&
    history.headId === current.id &&
    history.tailId === current.id &&
    (current.url === 'about:newtab' || current.url === 'about:blank')
  ) {
    nodes[current.id] = { ...current, url: page.url, title: page.title, visitedAt: Date.now() };
    return {
      history: { ...history, nodes, headId: current.id, tailId: current.id, currentId: current.id },
      truncatedCount: 0,
      nextNodeNumber: nodeNumber,
    };
  }

  if (current) {
    // Visiting after a BACK truncates every forward node in O(forward) steps.
    let cursor = current.nextId;
    nodes[current.id] = { ...current, nextId: null };
    while (cursor) {
      const node = nodes[cursor];
      if (!node) break;
      const following = node.nextId;
      delete nodes[cursor];
      truncatedCount += 1;
      cursor = following;
    }
  }

  const node: HistoryNode = {
    id: `node_${nodeNumber}`,
    url: page.url,
    title: page.title,
    visitedAt: Date.now(),
    prevId: current ? current.id : null,
    nextId: null,
  };
  nodes[node.id] = node;
  if (current) {
    nodes[current.id] = { ...current, nextId: node.id };
  }

  const headStillValid = history.headId ? Boolean(nodes[history.headId]) : false;
  const headId = current
    ? headStillValid
      ? history.headId
      : current.id
    : node.id;

  return {
    history: { nodes, headId, tailId: node.id, currentId: node.id },
    truncatedCount,
    nextNodeNumber: nodeNumber + 1,
  };
}

export function visit(state: EngineState, rawUrl: string, tabId?: string): ActionResult {
  const targetId = tabId ?? state.activeTabId;
  const tab = getTab(state, targetId);
  if (!tab) {
    return finalize({
      state,
      actionType: 'VISIT',
      status: 'ERROR',
      message: `Tab "${targetId}" does not exist`,
      tabId: targetId,
      payload: rawUrl,
    });
  }

  const normalized = normalizeUrl(rawUrl);
  if (!normalized.ok) {
    return finalize({
      state,
      actionType: 'VISIT',
      status: 'ERROR',
      message: `Invalid URL: ${normalized.error}`,
      tabId: targetId,
      payload: rawUrl,
    });
  }

  const page = currentPage(tab);
  if (page && page.url === normalized.url) {
    return finalize({
      state,
      actionType: 'RELOAD',
      status: 'OK',
      message: `Reloaded "${page.title}" — same URL, no duplicate history node`,
      tabId: targetId,
      payload: normalized.url,
    });
  }

  const appended = appendToHistory(tab.history, normalized, state.nextIds.node);
  const tabs = state.tabs.map((item) =>
    item.id === targetId ? { ...item, history: appended.history } : item,
  );
  const nextState: EngineState = {
    ...state,
    tabs,
    nextIds: { ...state.nextIds, node: appended.nextNodeNumber },
  };
  const message =
    appended.truncatedCount > 0
      ? `Visited "${normalized.title}" — ${appended.truncatedCount} forward ${
          appended.truncatedCount === 1 ? 'entry' : 'entries'
        } removed`
      : `Visited "${normalized.title}"`;

  return finalize({
    state: nextState,
    actionType: 'VISIT',
    status: 'OK',
    message,
    tabId: targetId,
    truncatedCount: appended.truncatedCount,
    payload: normalized.url,
  });
}

function stepHistory(
  state: EngineState,
  direction: 'BACK' | 'FORWARD',
  tabId?: string,
): ActionResult {
  const targetId = tabId ?? state.activeTabId;
  const tab = getTab(state, targetId);
  if (!tab) {
    return finalize({
      state,
      actionType: direction,
      status: 'ERROR',
      message: `Tab "${targetId}" does not exist`,
      tabId: targetId,
    });
  }

  const page = currentPage(tab);
  const neighborId = page ? (direction === 'BACK' ? page.prevId : page.nextId) : null;

  if (!page || !neighborId) {
    return finalize({
      state,
      actionType: direction,
      status: 'BLOCKED',
      message: direction === 'BACK' ? 'Already at start of history' : 'No forward history available',
      tabId: targetId,
    });
  }

  const neighbor = tab.history.nodes[neighborId];
  if (!neighbor) {
    return finalize({
      state,
      actionType: direction,
      status: 'BLOCKED',
      message:
        direction === 'BACK'
          ? 'Previous history entry is missing from the tab'
          : 'Forward history entry is missing from the tab',
      tabId: targetId,
    });
  }

  const tabs = state.tabs.map((item) =>
    item.id === targetId
      ? { ...item, history: { ...item.history, currentId: neighbor.id } }
      : item,
  );

  return finalize({
    state: { ...state, tabs },
    actionType: direction,
    status: 'OK',
    message: `${direction === 'BACK' ? 'Back' : 'Forward'}: "${page.title}" → "${neighbor.title}"`,
    tabId: targetId,
    payload: neighbor.url,
  });
}

export function goBack(state: EngineState, tabId?: string): ActionResult {
  return stepHistory(state, 'BACK', tabId);
}

export function goForward(state: EngineState, tabId?: string): ActionResult {
  return stepHistory(state, 'FORWARD', tabId);
}

export function openTab(state: EngineState, initialUrl: string = DEFAULT_PAGE): ActionResult {
  const normalized = normalizeUrl(initialUrl);
  if (!normalized.ok) {
    return finalize({
      state,
      actionType: 'OPEN_TAB',
      status: 'ERROR',
      message: `Cannot open tab: ${normalized.error}`,
      tabId: state.activeTabId,
      payload: initialUrl,
    });
  }

  const shell = buildTab(state.nextIds.tab, state.nextIds.node, normalized, state.tabs);
  const nextState: EngineState = {
    ...state,
    tabs: [...state.tabs, shell.tab],
    activeTabId: shell.tab.id,
    mruOrder: [shell.tab.id, ...state.mruOrder.filter((id) => id !== shell.tab.id)],
    nextIds: { tab: shell.nextTabNumber, node: shell.nextNodeNumber },
  };

  return finalize({
    state: nextState,
    actionType: 'OPEN_TAB',
    status: 'OK',
    message: `Opened ${tabLabel(shell.tab.id)} at "${normalized.title}"`,
    tabId: shell.tab.id,
    payload: normalized.url,
  });
}

export function switchTab(state: EngineState, tabId: string): ActionResult {
  const tab = getTab(state, tabId);
  if (!tab) {
    return finalize({
      state,
      actionType: 'SWITCH_TAB',
      status: 'ERROR',
      message: `Tab "${tabId}" does not exist`,
      tabId,
      payload: tabId,
    });
  }

  const nextState: EngineState = {
    ...state,
    activeTabId: tabId,
    mruOrder: [tabId, ...state.mruOrder.filter((id) => id !== tabId)],
  };
  const alreadyActive = state.activeTabId === tabId;

  return finalize({
    state: nextState,
    actionType: 'SWITCH_TAB',
    status: 'OK',
    message: alreadyActive
      ? `Already on ${tabLabel(tabId)} — moved to the front of MRU order`
      : `Switched to ${tabLabel(tabId)}`,
    tabId,
    payload: tabId,
  });
}

export type CycleDirection = 'NEXT' | 'PREV';
export type CycleMode = 'LINEAR' | 'MRU';

export function cycleTab(
  state: EngineState,
  direction: CycleDirection,
  mode: CycleMode,
): ActionResult {
  if (state.tabs.length <= 1) {
    return finalize({
      state,
      actionType: 'CYCLE_TAB',
      status: 'BLOCKED',
      message: 'Only one tab open — cycling wraps onto itself',
      tabId: state.activeTabId,
      payload: `${direction}/${mode}`,
    });
  }

  let targetId: string | undefined;
  if (mode === 'LINEAR') {
    const index = state.tabs.findIndex((tab) => tab.id === state.activeTabId);
    const length = state.tabs.length;
    const nextIndex = direction === 'NEXT' ? (index + 1) % length : (index - 1 + length) % length;
    targetId = state.tabs[nextIndex]?.id;
  } else {
    const order = state.mruOrder.filter((id) => state.tabs.some((tab) => tab.id === id));
    const index = order.indexOf(state.activeTabId);
    if (index !== -1 && order.length > 1) {
      const nextIndex = direction === 'NEXT' ? (index + 1) % order.length : (index - 1 + order.length) % order.length;
      targetId = order[nextIndex];
    }
  }

  if (!targetId) {
    return finalize({
      state,
      actionType: 'CYCLE_TAB',
      status: 'BLOCKED',
      message: 'No cycle target available',
      tabId: state.activeTabId,
      payload: `${direction}/${mode}`,
    });
  }

  const nextState: EngineState = {
    ...state,
    activeTabId: targetId,
    mruOrder: [targetId, ...state.mruOrder.filter((id) => id !== targetId)],
  };

  return finalize({
    state: nextState,
    actionType: 'CYCLE_TAB',
    status: 'OK',
    message: `Cycled ${direction} (${mode.toLowerCase()}) to ${tabLabel(targetId)}`,
    tabId: targetId,
    payload: `${direction}/${mode}`,
  });
}

export function closeTab(state: EngineState, tabId?: string): ActionResult {
  const targetId = tabId ?? state.activeTabId;
  const tab = getTab(state, targetId);
  if (!tab) {
    return finalize({
      state,
      actionType: 'CLOSE_TAB',
      status: 'ERROR',
      message: `Tab "${targetId}" does not exist`,
      tabId: targetId,
      payload: targetId,
    });
  }

  const remaining = state.tabs.filter((item) => item.id !== targetId);

  if (remaining.length === 0) {
    const shell = buildTab(state.nextIds.tab, state.nextIds.node, newTabPage(), []);
    return finalize({
      state: {
        ...state,
        tabs: [shell.tab],
        activeTabId: shell.tab.id,
        mruOrder: [shell.tab.id],
        nextIds: { tab: shell.nextTabNumber, node: shell.nextNodeNumber },
      },
      actionType: 'CLOSE_TAB',
      status: 'OK',
      message: `Closed ${tabLabel(targetId)} (last tab) — opened a fresh New Tab`,
      tabId: shell.tab.id,
      payload: targetId,
    });
  }

  const remainingMru = state.mruOrder.filter(
    (id) => id !== targetId && remaining.some((item) => item.id === id),
  );
  const nextActiveId = remainingMru[0] ?? remaining[0].id;
  const nextState: EngineState = {
    ...state,
    tabs: remaining,
    activeTabId: nextActiveId,
    mruOrder: [nextActiveId, ...remainingMru.filter((id) => id !== nextActiveId)],
  };

  return finalize({
    state: nextState,
    actionType: 'CLOSE_TAB',
    status: 'OK',
    message: `Closed ${tabLabel(targetId)} — focus moved to ${tabLabel(nextActiveId)}`,
    tabId: nextActiveId,
    payload: targetId,
  });
}

export function injectFault(state: EngineState, fault: FaultType): ActionResult {
  const tab = getActiveTab(state);
  if (!tab) {
    return finalize({
      state,
      actionType: 'INJECT_FAULT',
      status: 'ERROR',
      message: 'No active tab available to corrupt',
      tabId: state.activeTabId,
      payload: fault,
    });
  }

  if (fault === 'DANGLING_ACTIVE') {
    const danglingId = `${tab.id}_missing`;
    return finalize({
      state: { ...state, activeTabId: danglingId },
      actionType: 'INJECT_FAULT',
      status: 'OK',
      message: `Fault injected: activeTabId now points at dangling "${danglingId}"`,
      tabId: tab.id,
      payload: fault,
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
        ? { ...item, history: { ...item.history, nodes: { ...item.history.nodes, [nodeId]: orphan } } }
        : item,
    );
    return finalize({
      state: { ...state, tabs, nextIds: { ...state.nextIds, node: state.nextIds.node + 1 } },
      actionType: 'INJECT_FAULT',
      status: 'OK',
      message: `Fault injected: "${nodeId}" is unreachable from the head`,
      tabId: tab.id,
      payload: fault,
    });
  }

  if (!tab.history.headId || !tab.history.tailId) {
    return finalize({
      state,
      actionType: 'INJECT_FAULT',
      status: 'ERROR',
      message: 'Cannot build a pointer cycle without a head and tail',
      tabId: tab.id,
      payload: fault,
    });
  }

  const head = tab.history.nodes[tab.history.headId];
  const tail = tab.history.nodes[tab.history.tailId];
  if (!head || !tail) {
    return finalize({
      state,
      actionType: 'INJECT_FAULT',
      status: 'ERROR',
      message: 'Cannot build a pointer cycle because head or tail is missing',
      tabId: tab.id,
      payload: fault,
    });
  }

  const nodes = {
    ...tab.history.nodes,
    [head.id]: { ...head, prevId: tail.id },
    [tail.id]: { ...tail, nextId: head.id },
  };
  const tabs = state.tabs.map((item) =>
    item.id === tab.id ? { ...item, history: { ...item.history, nodes } } : item,
  );

  return finalize({
    state: { ...state, tabs },
    actionType: 'INJECT_FAULT',
    status: 'OK',
    message: 'Fault injected: tail now points back at head, creating a cycle',
    tabId: tab.id,
    payload: fault,
  });
}

function repairHistory(
  history: TabHistory,
  nodeNumber: number,
): { history: TabHistory; repairs: number; nextNodeNumber: number } {
  const nodes = { ...history.nodes };
  let repairs = 0;
  const chain: string[] = [];
  const seen = new Set<string>();
  let cursor = history.headId;

  while (cursor) {
    const node: HistoryNode | undefined = nodes[cursor];
    if (!node || seen.has(cursor)) {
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

  let nextNodeNumber = nodeNumber;
  if (chain.length === 0) {
    const page = newTabPage();
    const node: HistoryNode = {
      id: `node_${nextNodeNumber}`,
      url: page.url,
      title: page.title,
      visitedAt: Date.now(),
      prevId: null,
      nextId: null,
    };
    nextNodeNumber += 1;
    nodes[node.id] = node;
    chain.push(node.id);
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

  const tailId = chain[chain.length - 1] ?? null;
  const currentId =
    history.currentId && survivors.has(history.currentId) ? history.currentId : tailId;
  if (currentId !== history.currentId) repairs += 1;

  return {
    history: { nodes, headId: chain[0] ?? null, tailId, currentId },
    repairs,
    nextNodeNumber,
  };
}

/** Rebuilds every tab chain, drops orphans, fixes pointers and MRU order. */
export function repairState(state: EngineState): ActionResult {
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

  let nodeNumber = state.nextIds.node;
  let tabs = uniqueTabs.map((tab) => {
    const repaired = repairHistory(tab.history, nodeNumber);
    nodeNumber = repaired.nextNodeNumber;
    repairs += repaired.repairs;
    return repaired.repairs > 0 ? { ...tab, history: repaired.history } : tab;
  });

  let activeTabId = state.activeTabId;
  if (tabs.length === 0) {
    const shell = buildTab(state.nextIds.tab, nodeNumber, newTabPage(), tabs);
    tabs = [shell.tab];
    activeTabId = shell.tab.id;
    nodeNumber = shell.nextNodeNumber;
    repairs += 1;
  }
  if (!tabs.some((tab) => tab.id === activeTabId)) {
    activeTabId = tabs[0].id;
    repairs += 1;
  }

  const validIds = tabs.map((tab) => tab.id);
  const rebuiltMru: string[] = [];
  for (const id of state.mruOrder) {
    if (!validIds.includes(id) || rebuiltMru.includes(id)) {
      repairs += 1;
      continue;
    }
    rebuiltMru.push(id);
  }
  for (const id of validIds) {
    if (!rebuiltMru.includes(id)) {
      rebuiltMru.push(id);
      repairs += 1;
    }
  }
  const mruOrder = [activeTabId, ...rebuiltMru.filter((id) => id !== activeTabId)];
  if (
    state.mruOrder.length !== mruOrder.length ||
    state.mruOrder.some((id, index) => id !== mruOrder[index])
  ) {
    repairs += 1;
  }

  let maxTabNumber = 0;
  for (const tab of tabs) {
    const match = /^tab_(\d+)$/.exec(tab.id);
    if (match?.[1]) maxTabNumber = Math.max(maxTabNumber, Number(match[1]));
  }
  const nextTabNumber = Math.max(state.nextIds.tab, maxTabNumber + 1);
  if (nextTabNumber !== state.nextIds.tab) repairs += 1;

  let maxNodeNumber = 0;
  for (const tab of tabs) {
    for (const id of Object.keys(tab.history.nodes)) {
      const match = /^node_(\d+)$/.exec(id);
      if (match?.[1]) maxNodeNumber = Math.max(maxNodeNumber, Number(match[1]));
    }
  }
  const nextNodeNumber = Math.max(nodeNumber, maxNodeNumber + 1);
  if (nextNodeNumber !== state.nextIds.node) repairs += 1;

  return finalize({
    state: {
      ...state,
      tabs,
      activeTabId,
      mruOrder,
      nextIds: { tab: nextTabNumber, node: nextNodeNumber },
    },
    actionType: 'REPAIR',
    status: 'OK',
    message:
      repairs === 0
        ? 'State already consistent — nothing to repair'
        : `Repaired state — ${repairs} issue${repairs === 1 ? '' : 's'} resolved`,
    tabId: activeTabId,
    payload: `${repairs}`,
  });
}

/** Fresh tabs; the append-only action log and its counter are kept. */
export function resetState(state: EngineState): ActionResult {
  const shell = buildTab(state.nextIds.tab, state.nextIds.node, newTabPage(), []);
  return finalize({
    state: {
      tabs: [shell.tab],
      activeTabId: shell.tab.id,
      mruOrder: [shell.tab.id],
      actionLog: state.actionLog,
      seqCounter: state.seqCounter,
      nextIds: { tab: shell.nextTabNumber, node: shell.nextNodeNumber },
    },
    actionType: 'RESET',
    status: 'OK',
    message: `Reset to a fresh session with one ${tabLabel(shell.tab.id)} — log preserved`,
    tabId: shell.tab.id,
    payload: null,
  });
}
