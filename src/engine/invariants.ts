import type {
  ActionStatus,
  ActionType,
  EngineState,
  HistoryNode,
  InvariantId,
  InvariantResult,
  InvariantSummary,
  Tab,
} from '../types/engine';
import type { ConsistencyFailure, ConsistencyReport } from './contract';

export interface InvariantContext {
  actionType: ActionType;
  status: ActionStatus;
}

export const INVARIANT_ORDER: InvariantId[] = [
  'INV_ACTIVE_TAB_EXISTS',
  'INV_UNIQUE_TAB_IDS',
  'INV_POINTER_VALIDITY',
  'INV_DLL_SYMMETRY',
  'INV_FORWARD_TRUNCATION',
  'INV_ACTION_LOG_MONOTONIC',
];

export const INVARIANT_LABELS: Record<InvariantId, string> = {
  INV_ACTIVE_TAB_EXISTS: 'Active tab exists',
  INV_UNIQUE_TAB_IDS: 'Unique tab IDs & MRU sync',
  INV_POINTER_VALIDITY: 'Head / tail / current pointers',
  INV_DLL_SYMMETRY: 'Doubly linked list symmetry',
  INV_FORWARD_TRUNCATION: 'Forward history truncation',
  INV_ACTION_LOG_MONOTONIC: 'Action log monotonic',
};

function nowMs(): number {
  return typeof performance !== 'undefined' ? performance.now() : Date.now();
}

function pointerProblems(tab: Tab): string[] {
  const { history } = tab;
  const problems: string[] = [];
  const nodeCount = Object.keys(history.nodes).length;

  if (nodeCount === 0) {
    if (history.headId !== null || history.tailId !== null || history.currentId !== null) {
      problems.push('empty history still holds head/tail/current pointers');
    } else {
      problems.push('tab has no history nodes');
    }
    return problems;
  }

  for (const [label, id] of [
    ['headId', history.headId],
    ['tailId', history.tailId],
    ['currentId', history.currentId],
  ] as const) {
    if (!id) {
      problems.push(`${label} is null`);
    } else if (!history.nodes[id]) {
      problems.push(`${label} "${id}" does not exist in nodes`);
    }
  }

  const head = history.headId ? history.nodes[history.headId] : undefined;
  const tail = history.tailId ? history.nodes[history.tailId] : undefined;
  if (head && head.prevId !== null) {
    problems.push(`head "${head.id}" prevId is "${head.prevId}" (expected null)`);
  }
  if (tail && tail.nextId !== null) {
    problems.push(`tail "${tail.id}" nextId is "${tail.nextId}" (expected null)`);
  }

  return problems;
}

function chainProblems(tab: Tab): string[] {
  const { history } = tab;
  const problems: string[] = [];
  const nodeCount = Object.keys(history.nodes).length;

  if (!history.headId) {
    problems.push('headId is null');
    return problems;
  }

  const visited = new Set<string>();
  let cursor: string | null = history.headId;
  let previous: HistoryNode | null = null;

  while (cursor) {
    if (visited.has(cursor)) {
      problems.push(`cycle detected at "${cursor}"`);
      break;
    }
    const node: HistoryNode | undefined = history.nodes[cursor];
    if (!node) {
      problems.push(`"${cursor}" is linked but missing from nodes`);
      break;
    }
    visited.add(cursor);

    const expectedPrev = previous ? previous.id : null;
    if (node.prevId !== expectedPrev) {
      const actual = node.prevId ? `"${node.prevId}"` : 'null';
      const expected = expectedPrev ? `"${expectedPrev}"` : 'null';
      problems.push(
        `"${node.id}" prevId is ${actual} but ${expected === 'null' ? 'nothing' : expected} points forward to it`,
      );
    }

    previous = node;
    cursor = node.nextId;
  }

  if (visited.size < nodeCount) {
    const orphans = Object.keys(history.nodes).filter((id) => !visited.has(id));
    problems.push(
      `${orphans.length} orphan node(s) unreachable from head: ${orphans.join(', ')}`,
    );
  }

  return problems;
}

function joinIssues(issues: string[]): string {
  return issues.length <= 2
    ? issues.join(' · ')
    : `${issues.slice(0, 2).join(' · ')} (+${issues.length - 2} more)`;
}

function pushResult(
  results: InvariantResult[],
  id: InvariantId,
  passed: boolean,
  detail: string,
): void {
  results.push({ id, title: INVARIANT_LABELS[id], passed, detail });
}

/**
 * Pure consistency engine. Runs all six invariants against the supplied state
 * and returns a report with a duration and concrete failure diagnostics.
 */
export function runConsistencyChecks(
  state: EngineState,
  lastActionType?: ActionType,
): ConsistencyReport {
  const startedAt = nowMs();
  const results: InvariantResult[] = [];

  const active = state.tabs.find((tab) => tab.id === state.activeTabId);

  pushResult(
    results,
    'INV_ACTIVE_TAB_EXISTS',
    state.tabs.length >= 1 && Boolean(active),
    state.tabs.length === 0
      ? '0 tabs open — at least one tab must exist'
      : active
        ? `${state.tabs.length} tab(s) open; activeTabId "${state.activeTabId}" exists`
        : `activeTabId "${state.activeTabId}" does not exist in [${state.tabs
            .map((tab) => tab.id)
            .join(', ')}]`,
  );

  const ids = state.tabs.map((tab) => tab.id);
  const idSet = new Set(ids);
  const mruSet = new Set(state.mruOrder);
  const duplicateIds = ids.filter((id, index) => ids.indexOf(id) !== index);
  const duplicateMru = state.mruOrder.filter((id, index) => state.mruOrder.indexOf(id) !== index);
  const missingFromMru = ids.filter((id) => !mruSet.has(id));
  const unknownInMru = state.mruOrder.filter((id) => !idSet.has(id));
  const uniquePassed =
    duplicateIds.length === 0 &&
    duplicateMru.length === 0 &&
    missingFromMru.length === 0 &&
    unknownInMru.length === 0;
  const uniqueProblems: string[] = [];
  if (duplicateIds.length > 0) {
    uniqueProblems.push(`duplicate tab id(s): ${[...new Set(duplicateIds)].join(', ')}`);
  }
  if (duplicateMru.length > 0) {
    uniqueProblems.push(`duplicate mruOrder entr(ies): ${[...new Set(duplicateMru)].join(', ')}`);
  }
  if (missingFromMru.length > 0) {
    uniqueProblems.push(`mruOrder is missing: ${missingFromMru.join(', ')}`);
  }
  if (unknownInMru.length > 0) {
    uniqueProblems.push(`mruOrder contains unknown tab id(s): ${unknownInMru.join(', ')}`);
  }
  pushResult(
    results,
    'INV_UNIQUE_TAB_IDS',
    uniquePassed,
    uniquePassed
      ? `${ids.length} unique tab id(s); mruOrder covers the same set`
      : joinIssues(uniqueProblems),
  );

  const pointerIssues = state.tabs.flatMap((tab) =>
    pointerProblems(tab).map((problem) => `${tab.id}: ${problem}`),
  );
  pushResult(
    results,
    'INV_POINTER_VALIDITY',
    pointerIssues.length === 0,
    pointerIssues.length === 0
      ? `${state.tabs.length} tab(s) point at existing nodes with null head.prev / tail.next`
      : joinIssues(pointerIssues),
  );

  const chainIssues = state.tabs.flatMap((tab) =>
    chainProblems(tab).map((problem) => `${tab.id}: ${problem}`),
  );
  pushResult(
    results,
    'INV_DLL_SYMMETRY',
    chainIssues.length === 0,
    chainIssues.length === 0
      ? `${state.tabs.length} tab(s) are acyclic, symmetric and fully reachable from head`
      : joinIssues(chainIssues),
  );

  if (lastActionType === 'VISIT') {
    if (!active) {
      pushResult(results, 'INV_FORWARD_TRUNCATION', false, 'No active tab to inspect after VISIT');
    } else {
      const { history } = active;
      const current = history.currentId ? history.nodes[history.currentId] : undefined;
      const problems: string[] = [];
      if (!current) {
        problems.push(`currentId "${history.currentId ?? 'null'}" is missing after VISIT`);
      } else {
        if (history.currentId !== history.tailId) {
          problems.push(
            `currentId "${current.id}" is not tailId "${history.tailId ?? 'null'}" after VISIT`,
          );
        }
        if (current.nextId !== null) {
          problems.push(`current node still has nextId "${current.nextId}" after VISIT`);
        }
      }
      pushResult(
        results,
        'INV_FORWARD_TRUNCATION',
        problems.length === 0,
        problems.length === 0
          ? `${active.id}: current is the tail and has no forward node after VISIT`
          : joinIssues(problems),
      );
    }
  } else {
    pushResult(
      results,
      'INV_FORWARD_TRUNCATION',
      true,
      lastActionType
        ? `Not applicable after ${lastActionType} (checked after VISIT only)`
        : 'Not applicable (no successful VISIT was the last action)',
    );
  }

  let logProblem: string | null = null;
  for (let index = 0; index < state.actionLog.length; index += 1) {
    const record = state.actionLog[index];
    if (!record) {
      logProblem = `actionLog[${index}] is missing`;
      break;
    }
    if (record.seq !== index + 1) {
      logProblem = `actionLog[${index}].seq is ${record.seq} (expected ${index + 1})`;
      break;
    }
  }
  pushResult(
    results,
    'INV_ACTION_LOG_MONOTONIC',
    logProblem === null,
    logProblem ?? `${state.actionLog.length} record(s) numbered 1…${state.actionLog.length}`,
  );

  const failures: ConsistencyFailure[] = results
    .filter((result) => !result.passed)
    .map((result) => ({ id: result.id, message: `${result.title}: ${result.detail}` }));

  return {
    passed: failures.length === 0,
    allPassed: failures.length === 0,
    checkedAt: Date.now(),
    durationMs: Math.max(0, nowMs() - startedAt),
    lastActionType: lastActionType ?? null,
    total: results.length,
    passedCount: results.filter((result) => result.passed).length,
    failedCount: failures.length,
    results,
    failures,
  };
}

/**
 * Stage 0 compatibility shim: the earlier engine/UI call this with the last
 * action's type and status. Forward truncation is only meaningful for a
 * successful VISIT.
 */
export function checkInvariants(
  state: EngineState,
  context: InvariantContext,
): InvariantResult[] {
  const lastActionType =
    context.actionType === 'VISIT' && context.status === 'OK' ? 'VISIT' : undefined;
  return runConsistencyChecks(state, lastActionType).results;
}

export function summarizeInvariants(results: InvariantResult[]): InvariantSummary {
  const failedIds = results.filter((result) => !result.passed).map((result) => result.id);
  return {
    total: results.length,
    passed: results.length - failedIds.length,
    failed: failedIds.length,
    failedIds,
  };
}
