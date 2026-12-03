import { describe, expect, it } from 'vitest';
import type { EngineState, HistoryNode } from '../types/engine';
import type {
  BrowserEngineState,
  EngineAction,
  EngineDispatchResult,
  FaultType,
  InvariantId,
} from './contract';
import {
  createInitialState,
  dispatchEngineAction,
  readHistoryChain,
} from './browserEngine';
import { parseCommands } from './commandParser';
import { runConsistencyChecks } from './invariants';
import { MAX_URL_LENGTH, normalizeUrl } from './urlValidator';

const visit = (state: BrowserEngineState, url: string): EngineDispatchResult =>
  dispatchEngineAction(state, { type: 'VISIT', url });

function chainOf(state: EngineState): HistoryNode[] {
  const tab = state.tabs.find((item) => item.id === state.activeTabId);
  return tab ? readHistoryChain(tab.history) : [];
}

function titles(state: EngineState): string[] {
  return chainOf(state).map((node) => node.title);
}

function currentPage(state: EngineState): HistoryNode | null {
  const tab = state.tabs.find((item) => item.id === state.activeTabId);
  return tab && tab.history.currentId
    ? (tab.history.nodes[tab.history.currentId] ?? null)
    : null;
}

function expectConsistent(result: EngineDispatchResult): BrowserEngineState {
  expect(result.status).toBe('OK');
  expect(result.report.passed).toBe(true);
  expect(result.report.allPassed).toBe(true);
  expect(result.state.lastReport).toBe(result.report);
  expect(result.state.lastReport.allPassed).toBe(true);
  expect(result.record.invariantSummary.failed).toBe(0);
  return result.state;
}

function visitedState(urls: string[]): BrowserEngineState {
  return urls.reduce<BrowserEngineState>(
    (state, url) => expectConsistent(visit(state, url)),
    createInitialState(),
  );
}

describe('createInitialState', () => {
  it('starts with one verified about:newtab tab', () => {
    const state = createInitialState();
    expect(state.tabs).toHaveLength(1);
    expect(state.tabs[0]?.id).toBe('tab_1');
    expect(state.activeTabId).toBe('tab_1');
    expect(state.mruOrder).toEqual(['tab_1']);
    expect(state.actionLog).toHaveLength(0);
    expect(state.lastError).toBeNull();
    expect(state.lastReport.total).toBe(6);
    expect(state.lastReport.passedCount).toBe(6);
    expect(state.lastReport.allPassed).toBe(true);
    expect(currentPage(state)?.url).toBe('about:newtab');
    expect(currentPage(state)?.title).toBe('New Tab');

    const report = runConsistencyChecks(state);
    expect(report.results).toHaveLength(6);
    expect(report.passed).toBe(true);
    expect(report.failures).toEqual([]);
    expect(report.durationMs).toBeGreaterThanOrEqual(0);
  });
});

describe('normalizeUrl', () => {
  it('accepts about:newtab with any casing and trims it', () => {
    expect(normalizeUrl('  about:newtab  ')).toEqual({
      ok: true,
      url: 'about:newtab',
      title: 'New Tab',
    });
    expect(normalizeUrl('ABOUT:NEWTAB').ok).toBe(true);
  });

  it('upgrades bare domains and keeps paths', () => {
    const result = normalizeUrl('github.com/docs');
    expect(result.ok).toBe(true);
    if (!result.ok) throw new Error('expected github.com/docs to normalize');
    expect(result.url).toBe('https://github.com/docs');
    expect(result.title).toBe('GitHub · /docs');
  });

  it('keeps explicit http(s) URLs and allows host ports', () => {
    const explicit = normalizeUrl('https://example.com/path?q=1');
    expect(explicit.ok).toBe(true);
    if (!explicit.ok) throw new Error('expected explicit URL to normalize');
    expect(explicit.url).toBe('https://example.com/path?q=1');

    const withPort = normalizeUrl('github.com:8080/docs');
    expect(withPort.ok).toBe(true);
    if (withPort.ok) expect(withPort.url).toBe('https://github.com:8080/docs');
  });

  it('rejects blank, whitespace, missing hostname, unsupported schemes and long URLs', () => {
    const invalid = [
      '',
      '   ',
      'not a url',
      'http://',
      'https://',
      'javascript:alert(1)',
      'ftp://example.com',
      'about:blank',
      'x'.repeat(MAX_URL_LENGTH + 1),
    ];
    for (const input of invalid) {
      expect(normalizeUrl(input).ok, input).toBe(false);
    }
  });
});

describe('VISIT', () => {
  it('appends a normalized node with a friendly title', () => {
    const result = visit(createInitialState(), '  github.com/docs  ');
    expect(result.status).toBe('OK');
    expect(result.record.actionType).toBe('VISIT');
    expect(result.record.seq).toBe(1);
    expect(result.truncatedCount).toBe(0);
    expect(result.report.passed).toBe(true);
    expect(result.report.lastActionType).toBe('VISIT');

    const page = currentPage(result.state);
    expect(page?.url).toBe('https://github.com/docs');
    expect(page?.title).toBe('GitHub · /docs');
    expect(page?.nextId).toBeNull();
    expect(titles(result.state)).toEqual(['New Tab', 'GitHub · /docs']);
  });

  it('logs RELOAD without duplicating the current URL', () => {
    const state = visitedState(['github.com']);
    const nodeCount = Object.keys(state.tabs[0]?.history.nodes ?? {}).length;

    const reload = visit(state, ' github.com ');
    expect(reload.status).toBe('OK');
    expect(reload.record.actionType).toBe('RELOAD');
    expect(reload.report.passed).toBe(true);
    expect(Object.keys(reload.state.tabs[0]?.history.nodes ?? {})).toHaveLength(nodeCount);
    expect(titles(reload.state)).toEqual(['New Tab', 'GitHub']);
  });

  it('rejects invalid URLs without touching history or forward nodes', () => {
    let state = visitedState(['google.com']);
    state = expectConsistent(dispatchEngineAction(state, { type: 'BACK' }));
    const before = state.tabs[0]?.history;
    const forwardNodeId = before?.nodes[before.currentId ?? '']?.nextId;
    expect(forwardNodeId).toBeTruthy();

    const invalid = visit(state, 'javascript:alert(1)');
    expect(invalid.status).toBe('ERROR');
    expect(invalid.lastError).toContain('Unsupported URL scheme');
    expect(invalid.state.lastError).toBeTruthy();
    expect(invalid.state.tabs).toEqual(state.tabs);
    expect(invalid.state.tabs[0]?.history.nodes[before?.currentId ?? '']?.nextId).toBe(
      forwardNodeId,
    );
    expect(invalid.report.passed).toBe(true);
    expect(invalid.record.seq).toBe(state.actionLog.length + 1);
  });

  it.each([
    [''] as const,
    ['   '] as const,
    ['not a url'] as const,
    ['http://'] as const,
    ['ftp://example.com'] as const,
    ['about:blank'] as const,
  ])('logs an ERROR for %s', (url) => {
    const result = visit(createInitialState(), url);
    expect(result.status).toBe('ERROR');
    expect(result.record.status).toBe('ERROR');
    expect(result.lastError).toBeTruthy();
    expect(result.state.tabs).toHaveLength(1);
    expect(result.state.actionLog).toHaveLength(1);
    expect(result.report.passed).toBe(true);
  });

  it('truncates every forward node and leaves zero orphans', () => {
    let state = visitedState(['google.com', 'youtube.com', 'github.com']);
    state = expectConsistent(dispatchEngineAction(state, { type: 'BACK' }));
    state = expectConsistent(dispatchEngineAction(state, { type: 'BACK' }));

    const truncated = visit(state, 'wikipedia.org');
    expect(truncated.status).toBe('OK');
    expect(truncated.truncatedCount).toBe(2);
    expect(titles(truncated.state)).toEqual(['New Tab', 'Google', 'Wikipedia']);

    const tab = truncated.state.tabs[0];
    expect(tab).toBeDefined();
    if (!tab) throw new Error('active tab missing');
    expect(Object.keys(tab.history.nodes)).toHaveLength(3);
    expect(tab.history.currentId).toBe(tab.history.tailId);
    expect(tab.history.nodes[tab.history.currentId ?? '']?.nextId).toBeNull();
    expect(truncated.report.passed).toBe(true);
  });

  it('does not truncate anything when visiting at the tail', () => {
    const state = visitedState(['google.com']);
    const result = visit(state, 'youtube.com');
    expect(result.truncatedCount).toBe(0);
    expect(titles(result.state)).toEqual(['New Tab', 'Google', 'YouTube']);
  });
});

describe('BACK / FORWARD', () => {
  it('blocks at both boundaries without mutating history', () => {
    let state = visitedState(['google.com']);
    state = expectConsistent(dispatchEngineAction(state, { type: 'BACK' }));

    const back = dispatchEngineAction(state, { type: 'BACK' });
    expect(back.status).toBe('BLOCKED');
    expect(back.record.status).toBe('BLOCKED');
    expect(back.message).toBe('Already at start of history');
    expect(back.state.tabs).toEqual(state.tabs);

    const forward = dispatchEngineAction(createInitialState(), { type: 'FORWARD' });
    expect(forward.status).toBe('BLOCKED');
    expect(forward.message).toBe('No forward history available');
  });

  it('moves the current pointer without changing the chain', () => {
    const state = visitedState(['google.com', 'youtube.com']);
    const before = titles(state);

    const back = dispatchEngineAction(state, { type: 'BACK' });
    expect(back.status).toBe('OK');
    expect(currentPage(back.state)?.title).toBe('Google');
    expect(titles(back.state)).toEqual(before);

    const forward = dispatchEngineAction(back.state, { type: 'FORWARD' });
    expect(forward.status).toBe('OK');
    expect(currentPage(forward.state)?.title).toBe('YouTube');
    expect(titles(forward.state)).toEqual(before);
  });
});

describe('tabs', () => {
  it('opens validated tabs, activates them and pushes to MRU front', () => {
    const state = createInitialState();
    const opened = expectConsistent(
      dispatchEngineAction(state, { type: 'OPEN_TAB', url: 'python.org' }),
    );
    expect(opened.tabs).toHaveLength(2);
    expect(opened.activeTabId).toBe('tab_2');
    expect(opened.mruOrder).toEqual(['tab_2', 'tab_1']);
    expect(titles(opened)).toEqual(['Python Docs']);

    const defaultTab = expectConsistent(dispatchEngineAction(state, { type: 'OPEN_TAB' }));
    expect(currentPage(defaultTab)?.url).toBe('about:newtab');

    const invalid = dispatchEngineAction(state, {
      type: 'OPEN_TAB',
      url: 'javascript:alert(1)',
    });
    expect(invalid.status).toBe('ERROR');
    expect(invalid.state.tabs).toHaveLength(1);
    expect(invalid.lastError).toBeTruthy();
  });

  it('switches by tab id and by 1-based index', () => {
    let state = createInitialState();
    state = expectConsistent(dispatchEngineAction(state, { type: 'OPEN_TAB', url: 'python.org' }));

    const byId = dispatchEngineAction(state, { type: 'SWITCH_TAB', tabId: 'tab_1' });
    expect(byId.status).toBe('OK');
    expect(byId.state.activeTabId).toBe('tab_1');
    expect(byId.state.mruOrder).toEqual(['tab_1', 'tab_2']);

    const byIndex = dispatchEngineAction(byId.state, { type: 'SWITCH_TAB', tabIndex: 2 });
    expect(byIndex.state.activeTabId).toBe('tab_2');
  });

  it('rejects missing tabs and invalid indices', () => {
    let state = createInitialState();
    state = expectConsistent(dispatchEngineAction(state, { type: 'OPEN_TAB' }));

    const missing = dispatchEngineAction(state, { type: 'SWITCH_TAB', tabId: 'tab_99' });
    expect(missing.status).toBe('ERROR');
    expect(missing.lastError).toContain('does not exist');

    const outOfRange = dispatchEngineAction(state, { type: 'SWITCH_TAB', tabIndex: 3 });
    expect(outOfRange.status).toBe('ERROR');

    const zero = dispatchEngineAction(state, { type: 'SWITCH_TAB', tabIndex: 0 });
    expect(zero.status).toBe('ERROR');
  });

  it('replaces the last tab with a fresh about:newtab tab', () => {
    const before = createInitialState();
    const closed = dispatchEngineAction(before, { type: 'CLOSE_TAB' });
    expect(closed.status).toBe('OK');
    expect(closed.state.tabs).toHaveLength(1);
    expect(closed.state.tabs[0]?.id).not.toBe(before.activeTabId);
    expect(closed.state.activeTabId).toBe(closed.state.tabs[0]?.id);
    expect(closed.state.mruOrder).toEqual([closed.state.tabs[0]?.id]);
    expect(currentPage(closed.state)?.url).toBe('about:newtab');
    expect(closed.report.passed).toBe(true);
  });

  it('activates the next valid MRU tab when closing', () => {
    let state = createInitialState();
    state = expectConsistent(dispatchEngineAction(state, { type: 'OPEN_TAB', url: 'python.org' }));
    state = expectConsistent(dispatchEngineAction(state, { type: 'OPEN_TAB', url: 'example.com' }));

    const closed = dispatchEngineAction(state, { type: 'CLOSE_TAB', tabId: 'tab_3' });
    expect(closed.status).toBe('OK');
    expect(closed.state.tabs.map((tab) => tab.id)).toEqual(['tab_1', 'tab_2']);
    expect(closed.state.activeTabId).toBe('tab_2');

    const background = dispatchEngineAction(state, { type: 'CLOSE_TAB', tabIndex: 1 });
    expect(background.status).toBe('OK');
    expect(background.state.tabs.map((tab) => tab.id)).toEqual(['tab_2', 'tab_3']);
    expect(background.report.passed).toBe(true);
  });
});

describe('tab cycling', () => {
  it('blocks cleanly with one tab', () => {
    const result = dispatchEngineAction(createInitialState(), {
      type: 'CYCLE_TAB',
      direction: 'NEXT',
      mode: 'LINEAR',
    });
    expect(result.status).toBe('BLOCKED');
    expect(result.record.status).toBe('BLOCKED');
    expect(result.state.tabs).toHaveLength(1);
  });

  it('wraps linearly in both directions', () => {
    let state = createInitialState();
    state = expectConsistent(dispatchEngineAction(state, { type: 'OPEN_TAB', url: 'python.org' }));
    state = expectConsistent(dispatchEngineAction(state, { type: 'OPEN_TAB', url: 'example.com' }));

    const next = dispatchEngineAction(state, {
      type: 'CYCLE_TAB',
      direction: 'NEXT',
      mode: 'LINEAR',
    });
    expect(next.state.activeTabId).toBe('tab_1');

    const prev = dispatchEngineAction(next.state, {
      type: 'CYCLE_TAB',
      direction: 'PREV',
      mode: 'LINEAR',
    });
    expect(prev.state.activeTabId).toBe('tab_3');
  });

  it('moves circularly through MRU order', () => {
    let state = createInitialState();
    state = expectConsistent(dispatchEngineAction(state, { type: 'OPEN_TAB', url: 'python.org' }));
    state = expectConsistent(dispatchEngineAction(state, { type: 'OPEN_TAB', url: 'example.com' }));
    state = expectConsistent(dispatchEngineAction(state, { type: 'SWITCH_TAB', tabId: 'tab_1' }));
    expect(state.mruOrder).toEqual(['tab_1', 'tab_3', 'tab_2']);

    const next = dispatchEngineAction(state, { type: 'CYCLE_TAB', direction: 'NEXT', mode: 'MRU' });
    expect(next.status).toBe('OK');
    expect(next.state.activeTabId).toBe('tab_3');

    const backToFirst = dispatchEngineAction(next.state, {
      type: 'CYCLE_TAB',
      direction: 'NEXT',
      mode: 'MRU',
    });
    expect(backToFirst.state.activeTabId).toBe('tab_1');

    const prev = dispatchEngineAction(state, { type: 'CYCLE_TAB', direction: 'PREV', mode: 'MRU' });
    expect(prev.state.activeTabId).toBe('tab_2');
  });
});

describe('fault injection and recovery', () => {
  function corrupted(fault: FaultType): EngineDispatchResult {
    const state = visitedState(['google.com', 'youtube.com']);
    const result = dispatchEngineAction(state, { type: 'INJECT_FAULT', fault });
    expect(result.status).toBe('OK');
    expect(result.record.invariantSummary.failed).toBeGreaterThan(0);
    expect(result.report.passed).toBe(false);
    return result;
  }

  it('breaks only DLL symmetry for ORPHAN_NODE and repairs it', () => {
    const orphan = corrupted('ORPHAN_NODE');
    expect(orphan.report.failures.map((failure) => failure.id)).toEqual(['INV_DLL_SYMMETRY']);

    const repaired = dispatchEngineAction(orphan.state, { type: 'REPAIR_STATE' });
    expect(repaired.status).toBe('OK');
    expect(repaired.report.passed).toBe(true);

    const tab = repaired.state.tabs.find((item) => item.id === repaired.state.activeTabId);
    expect(tab).toBeDefined();
    if (!tab) throw new Error('active tab missing');
    expect(Object.keys(tab.history.nodes)).toHaveLength(readHistoryChain(tab.history).length);
  });

  it('breaks only DLL symmetry for BROKEN_PREV_LINK and repairs it', () => {
    const broken = corrupted('BROKEN_PREV_LINK');
    expect(broken.report.failures.map((failure) => failure.id)).toEqual(['INV_DLL_SYMMETRY']);

    const repaired = dispatchEngineAction(broken.state, { type: 'REPAIR_STATE' });
    expect(repaired.report.passed).toBe(true);
    expect(titles(repaired.state)).toEqual(['New Tab', 'Google', 'YouTube']);
  });

  it('breaks only the active-tab invariant for INVALID_ACTIVE_TAB and repairs it', () => {
    const invalid = corrupted('INVALID_ACTIVE_TAB');
    expect(invalid.report.failures.map((failure) => failure.id)).toEqual([
      'INV_ACTIVE_TAB_EXISTS',
    ]);
    expect(invalid.state.tabs.some((tab) => tab.id === invalid.state.activeTabId)).toBe(false);

    const repaired = dispatchEngineAction(invalid.state, { type: 'REPAIR_STATE' });
    expect(repaired.report.passed).toBe(true);
    expect(repaired.state.tabs.some((tab) => tab.id === repaired.state.activeTabId)).toBe(true);
  });

  it('reports nothing to repair on a clean state', () => {
    const state = visitedState(['google.com']);
    const repaired = dispatchEngineAction(state, { type: 'REPAIR_STATE' });
    expect(repaired.status).toBe('OK');
    expect(repaired.message).toContain('already consistent');
    expect(repaired.report.passed).toBe(true);
  });
});

describe('RESET', () => {
  it('restores a clean session and restarts the log', () => {
    const state = visitedState(['google.com']);
    const reset = dispatchEngineAction(state, { type: 'RESET' });
    expect(reset.status).toBe('OK');
    expect(reset.state.tabs).toHaveLength(1);
    expect(reset.state.tabs[0]?.id).not.toBe(state.activeTabId);
    expect(reset.state.actionLog).toHaveLength(1);
    expect(reset.state.actionLog[0]?.seq).toBe(1);
    expect(reset.state.actionLog[0]?.actionType).toBe('RESET');
    expect(reset.state.seqCounter).toBe(1);
    expect(reset.state.lastError).toBeNull();
    expect(currentPage(reset.state)?.url).toBe('about:newtab');
    expect(reset.report.passed).toBe(true);
  });
});

describe('action log and error state', () => {
  it('appends exactly one monotonically numbered record per action', () => {
    const actions: EngineAction[] = [
      { type: 'VISIT', url: 'github.com' },
      { type: 'BACK' },
      { type: 'FORWARD' },
      { type: 'VISIT', url: 'javascript:alert(1)' },
      { type: 'OPEN_TAB', url: 'python.org' },
      { type: 'SWITCH_TAB', tabId: 'tab_1' },
      { type: 'CYCLE_TAB', direction: 'NEXT', mode: 'LINEAR' },
      { type: 'CLOSE_TAB' },
    ];

    let state = createInitialState();
    const results = actions.map((action) => {
      const result = dispatchEngineAction(state, action);
      state = result.state;
      return result;
    });

    expect(state.actionLog).toHaveLength(actions.length);
    state.actionLog.forEach((record, index) => {
      expect(record.seq).toBe(index + 1);
    });
    for (const result of results) {
      expect(
        result.report.results.find((item) => item.id === 'INV_ACTION_LOG_MONOTONIC')?.passed,
      ).toBe(true);
    }
  });

  it('sets lastError on ERROR and clears it on success or BLOCKED', () => {
    const failed = visit(createInitialState(), 'javascript:alert(1)');
    expect(failed.state.lastError).toBeTruthy();

    const success = visit(failed.state, 'github.com');
    expect(success.status).toBe('OK');
    expect(success.state.lastError).toBeNull();

    const blocked = dispatchEngineAction(success.state, { type: 'FORWARD' });
    expect(blocked.status).toBe('BLOCKED');
    expect(blocked.state.lastError).toBeNull();
  });

  it('never mutates the supplied state', () => {
    const state = visitedState(['github.com']);
    const snapshot = JSON.stringify(state);

    dispatchEngineAction(state, { type: 'VISIT', url: 'youtube.com' });
    expect(JSON.stringify(state)).toBe(snapshot);

    dispatchEngineAction(state, { type: 'INJECT_FAULT', fault: 'ORPHAN_NODE' });
    expect(JSON.stringify(state)).toBe(snapshot);

    dispatchEngineAction(state, { type: 'RESET' });
    expect(JSON.stringify(state)).toBe(snapshot);
  });
});

describe('runConsistencyChecks diagnostics', () => {
  it('flags surviving forward history after a VISIT context', () => {
    const state = visitedState(['google.com', 'youtube.com']);
    const afterBack = expectConsistent(dispatchEngineAction(state, { type: 'BACK' }));

    const report = runConsistencyChecks(afterBack, 'VISIT');
    expect(report.passed).toBe(false);
    expect(report.failures.map((failure) => failure.id)).toEqual(['INV_FORWARD_TRUNCATION']);
    expect(report.failures[0]?.message).toContain('is not tailId');
    expect(report.durationMs).toBeGreaterThanOrEqual(0);
  });

  it('detects a broken action-log sequence', () => {
    const state = visitedState(['github.com']);
    const corrupted: EngineState = {
      ...state,
      actionLog: state.actionLog.map((record, index) =>
        index === 0 ? { ...record, seq: 4 } : record,
      ),
    };

    const report = runConsistencyChecks(corrupted);
    expect(report.failures.map((failure) => failure.id)).toEqual(['INV_ACTION_LOG_MONOTONIC']);
    expect(report.failures[0]?.message).toContain('seq is 4');
  });

  it('detects diverging MRU order and duplicate tab IDs', () => {
    const state = visitedState(['github.com']);

    const badMru: EngineState = { ...state, mruOrder: ['tab_1', 'tab_1'] };
    expect(runConsistencyChecks(badMru).failures.map((failure) => failure.id)).toEqual([
      'INV_UNIQUE_TAB_IDS',
    ]);

    const duplicateTab: EngineState = {
      ...state,
      tabs: [state.tabs[0], state.tabs[0]],
    };
    const duplicateReport = runConsistencyChecks(duplicateTab);
    expect(duplicateReport.failures.map((failure) => failure.id)).toEqual([
      'INV_UNIQUE_TAB_IDS',
    ]);
    expect(duplicateReport.failures[0]?.message).toContain('duplicate tab id');
  });

  it('detects dangling pointers and a missing active tab', () => {
    const state = visitedState(['github.com']);
    const tab = state.tabs[0];
    if (!tab) throw new Error('active tab missing');

    const dangling: EngineState = {
      ...state,
      tabs: [
        {
          ...tab,
          history: { ...tab.history, currentId: 'node_999' },
        },
      ],
    };
    expect(runConsistencyChecks(dangling).failures.map((failure) => failure.id)).toEqual([
      'INV_POINTER_VALIDITY',
    ]);

    const invalidActive: EngineState = { ...state, activeTabId: 'tab_missing' };
    expect(runConsistencyChecks(invalidActive).failures.map((failure) => failure.id)).toEqual([
      'INV_ACTIVE_TAB_EXISTS',
    ]);
  });
});

describe('parseCommands', () => {
  it('skips blank lines and comments while keeping 1-based line numbers', () => {
    const script = [
      '# leading comment',
      '',
      'VISIT github.com',
      'BACK',
      '  FORWARD  ',
      'NEW_TAB',
      'NEW_TAB python.org',
      'SWITCH 1',
      'SWITCH tab_2',
      'CLOSE 2',
      'CLOSE tab_1',
      'CYCLE_NEXT',
      'CYCLE_PREV MRU',
    ].join('\n');

    const parsed = parseCommands(script);
    expect(parsed).toHaveLength(11);
    expect(parsed[0]).toEqual({
      lineNumber: 3,
      input: 'VISIT github.com',
      action: { type: 'VISIT', url: 'github.com' },
      error: null,
    });
    expect(parsed[1]?.action).toEqual({ type: 'BACK' });
    expect(parsed[2]?.lineNumber).toBe(5);
    expect(parsed[3]?.action).toEqual({ type: 'OPEN_TAB' });
    expect(parsed[4]?.action).toEqual({ type: 'OPEN_TAB', url: 'python.org' });
    expect(parsed[5]?.action).toEqual({ type: 'SWITCH_TAB', tabIndex: 1 });
    expect(parsed[6]?.action).toEqual({ type: 'SWITCH_TAB', tabId: 'tab_2' });
    expect(parsed[7]?.action).toEqual({ type: 'CLOSE_TAB', tabIndex: 2 });
    expect(parsed[8]?.action).toEqual({ type: 'CLOSE_TAB', tabId: 'tab_1' });
    expect(parsed[9]?.action).toEqual({
      type: 'CYCLE_TAB',
      direction: 'NEXT',
      mode: 'LINEAR',
    });
    expect(parsed[10]?.action).toEqual({
      type: 'CYCLE_TAB',
      direction: 'PREV',
      mode: 'MRU',
    });
  });

  it('reports line-numbered errors without throwing', () => {
    const script = [
      'VISIT',
      'SWITCH 0',
      'SWITCH -2',
      'SWITCH 1.5',
      'NEW_TAB one two',
      'BACK now',
      'CLOSE 1 2',
      'CYCLE_NEXT SIDEWAYS',
      'TELEPORT 1',
    ].join('\n');

    const parsed = parseCommands(script);
    expect(parsed).toHaveLength(9);
    expect(parsed.map((line) => line.lineNumber)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    for (const line of parsed) {
      expect(line.action).toBeNull();
      expect(line.error).toBeTruthy();
    }
    expect(parsed[0]?.error).toContain('VISIT');
    expect(parsed[7]?.error).toContain('LINEAR or MRU');
    expect(() => parseCommands('\u0000\n#\n')).not.toThrow();
  });

  it('drives the engine end-to-end, resolving 1-based indices', () => {
    const parsed = parseCommands(
      ['VISIT google.com', 'VISIT youtube.com', 'NEW_TAB', 'SWITCH 1', 'BACK'].join('\n'),
    );

    let state = createInitialState();
    for (const line of parsed) {
      expect(line.error).toBeNull();
      if (!line.action) throw new Error(`missing action on line ${line.lineNumber}`);
      state = dispatchEngineAction(state, line.action).state;
    }

    expect(state.tabs).toHaveLength(2);
    expect(state.activeTabId).toBe('tab_1');
    expect(currentPage(state)?.title).toBe('Google');
    expect(state.lastError).toBeNull();
  });

  it('surfaces invalid targets as engine errors', () => {
    const parsed = parseCommands('SWITCH 9');
    const action = parsed[0]?.action;
    if (!action) throw new Error('expected SWITCH 9 to parse');

    const result = dispatchEngineAction(createInitialState(), action);
    expect(result.status).toBe('ERROR');
    expect(result.lastError).toContain('Tab index 9');
  });
});

describe('adversarial edge cases', () => {
  it('closes the last tab three times consecutively into fresh verified tabs', () => {
    let state = createInitialState();
    const seen = new Set([state.activeTabId]);

    for (let attempt = 0; attempt < 3; attempt += 1) {
      const result = dispatchEngineAction(state, { type: 'CLOSE_TAB' });
      expect(result.status).toBe('OK');
      expect(result.state.tabs).toHaveLength(1);
      const tabId = result.state.tabs[0]?.id;
      expect(tabId).toBeDefined();
      if (!tabId) throw new Error('close-last must create a replacement tab');
      expect(seen.has(tabId)).toBe(false);
      expect(result.state.activeTabId).toBe(tabId);
      expect(result.state.mruOrder).toEqual([tabId]);
      expect(currentPage(result.state)?.url).toBe('about:newtab');
      expect(result.report.passedCount).toBe(6);
      expect(result.report.allPassed).toBe(true);
      expect(result.state.lastReport.allPassed).toBe(true);
      seen.add(tabId);
      state = result.state;
    }
  });

  it('rejects invalid SWITCH_TAB/CLOSE_TAB ids and indices without mutations', () => {
    const state = visitedState(['github.com']);
    const invalidActions: EngineAction[] = [
      { type: 'SWITCH_TAB', tabId: 'tab_missing' },
      { type: 'SWITCH_TAB', tabIndex: 0 },
      { type: 'SWITCH_TAB', tabIndex: 2 },
      { type: 'SWITCH_TAB', tabIndex: 1.5 },
      { type: 'CLOSE_TAB', tabId: 'tab_missing' },
      { type: 'CLOSE_TAB', tabIndex: -1 },
      { type: 'CLOSE_TAB', tabIndex: 2 },
    ];

    for (const action of invalidActions) {
      const result = dispatchEngineAction(state, action);
      expect(result.status).toBe('ERROR');
      expect(result.lastError).toBeTruthy();
      expect(result.report.failures).toEqual([]);
      expect(result.report.allPassed).toBe(true);
      expect(result.state.lastReport.allPassed).toBe(true);
      expect(result.state.tabs).toEqual(state.tabs);
      expect(result.state.activeTabId).toBe(state.activeTabId);
    }
  });

  it('rejects over-limit and javascript URLs without touching history', () => {
    const state = visitedState(['github.com']);
    const tooLong = `https://example.com/${'a'.repeat(MAX_URL_LENGTH)}`;
    expect(tooLong.length).toBeGreaterThan(MAX_URL_LENGTH);

    for (const url of ['javascript:alert(1)', tooLong]) {
      const result = visit(state, url);
      expect(result.status).toBe('ERROR');
      expect(result.lastError).toBeTruthy();
      expect(result.state.tabs).toEqual(state.tabs);
      expect(result.report.allPassed).toBe(true);
      expect(result.state.lastReport.allPassed).toBe(true);
    }
  });
});

const FAULT_TARGETS: { fault: FaultType; target: InvariantId }[] = [
  { fault: 'ORPHAN_NODE', target: 'INV_DLL_SYMMETRY' },
  { fault: 'BROKEN_PREV_LINK', target: 'INV_DLL_SYMMETRY' },
  { fault: 'INVALID_ACTIVE_TAB', target: 'INV_ACTIVE_TAB_EXISTS' },
];

describe('fault matrix', () => {
  it.each(FAULT_TARGETS)(
    '$fault breaks only $target, and REPAIR_STATE/RESET restore 6/6',
    ({ fault, target }) => {
      const clean = visitedState(['google.com', 'youtube.com']);

      const injected = dispatchEngineAction(clean, { type: 'INJECT_FAULT', fault });
      expect(injected.status).toBe('OK');
      expect(injected.report.total).toBe(6);
      expect(injected.report.failedCount).toBe(1);
      expect(injected.report.passedCount).toBe(5);
      expect(injected.report.failures.map((failure) => failure.id)).toEqual([target]);
      expect(injected.report.allPassed).toBe(false);
      expect(injected.state.lastReport.allPassed).toBe(false);
      expect(injected.report.failures[0]?.message).toContain(': ');

      const repaired = dispatchEngineAction(injected.state, { type: 'REPAIR_STATE' });
      expect(repaired.status).toBe('OK');
      expect(repaired.report.passedCount).toBe(6);
      expect(repaired.report.failedCount).toBe(0);
      expect(repaired.report.allPassed).toBe(true);
      expect(repaired.state.lastReport.allPassed).toBe(true);

      const reset = dispatchEngineAction(injected.state, { type: 'RESET' });
      expect(reset.status).toBe('OK');
      expect(reset.report.passedCount).toBe(6);
      expect(reset.report.allPassed).toBe(true);
      expect(reset.state.lastReport.allPassed).toBe(true);
      expect(reset.state.lastError).toBeNull();
      expect(reset.state.tabs).toHaveLength(1);
    },
  );
});

function seededRng(seed: number): () => number {
  let value = seed >>> 0;
  return () => {
    value = (value + 0x6d2b79f5) >>> 0;
    let t = value;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick<T>(items: T[], rng: () => number): T {
  const item = items[Math.floor(rng() * items.length)];
  if (item === undefined) throw new Error('cannot pick from an empty list');
  return item;
}

const FUZZ_VALID_URLS = [
  'github.com',
  'google.com',
  'youtube.com/docs',
  'wikipedia.org',
  'example.com',
  'about:newtab',
  'developer.mozilla.org/en-US/',
];

const FUZZ_INVALID_URLS = [
  '',
  '   ',
  'not a url',
  'javascript:alert(1)',
  'ftp://example.com',
  'about:blank',
  'https://',
  `https://example.com/${'x'.repeat(MAX_URL_LENGTH)}`,
];

function randomFuzzAction(
  state: BrowserEngineState,
  rng: () => number,
): EngineAction {
  const roll = rng();

  if (roll < 0.3) {
    const current = currentPage(state);
    const kind = rng();
    let url: string;
    if (kind < 0.28) {
      url = pick(FUZZ_INVALID_URLS, rng);
    } else if (kind < 0.52 && current) {
      url = current.url;
    } else {
      url = pick(FUZZ_VALID_URLS, rng);
    }
    return { type: 'VISIT', url };
  }

  if (roll < 0.4) return { type: 'BACK' };
  if (roll < 0.5) return { type: 'FORWARD' };

  if (roll < 0.6) {
    return rng() < 0.3
      ? { type: 'OPEN_TAB' }
      : { type: 'OPEN_TAB', url: pick(FUZZ_VALID_URLS, rng) };
  }

  if (roll < 0.72) {
    if (rng() < 0.2) {
      return { type: 'SWITCH_TAB', tabId: `tab_${state.nextIds.tab + 100}` };
    }
    return rng() < 0.5
      ? { type: 'SWITCH_TAB', tabId: pick(state.tabs, rng).id }
      : {
          type: 'SWITCH_TAB',
          tabIndex: 1 + Math.floor(rng() * state.tabs.length),
        };
  }

  if (roll < 0.88) {
    return {
      type: 'CYCLE_TAB',
      direction: rng() < 0.5 ? 'NEXT' : 'PREV',
      mode: rng() < 0.5 ? 'LINEAR' : 'MRU',
    };
  }

  const closeKind = rng();
  if (closeKind < 0.25) return { type: 'CLOSE_TAB' };
  if (closeKind < 0.5) {
    return {
      type: 'CLOSE_TAB',
      tabIndex: state.tabs.length + 1 + Math.floor(rng() * 3),
    };
  }
  if (closeKind < 0.75) {
    return { type: 'CLOSE_TAB', tabId: pick(state.tabs, rng).id };
  }
  return {
    type: 'CLOSE_TAB',
    tabIndex: 1 + Math.floor(rng() * state.tabs.length),
  };
}

describe('property fuzz', () => {
  it('keeps six invariants green across 500 deterministic random actions', () => {
    const rng = seededRng(0x5eed1234);
    const exercised = new Set<EngineAction['type']>();
    const cycleModes = new Set<'LINEAR' | 'MRU'>();
    const cycleDirections = new Set<'NEXT' | 'PREV'>();
    let validVisits = 0;
    let duplicateVisits = 0;
    let invalidVisits = 0;
    let lastTabClosures = 0;
    let state = createInitialState();

    for (let step = 0; step < 500; step += 1) {
      const action = randomFuzzAction(state, rng);
      exercised.add(action.type);
      if (action.type === 'CYCLE_TAB') {
        cycleModes.add(action.mode);
        cycleDirections.add(action.direction);
      }
      const tabsBefore = state.tabs.length;

      let result: EngineDispatchResult | undefined;
      try {
        result = dispatchEngineAction(state, action);
      } catch (error) {
        throw new Error(
          `step ${step + 1} threw for ${JSON.stringify(action)}: ${String(error)}`,
        );
      }
      if (!result) throw new Error(`step ${step + 1} returned no result`);

      expect(result.state.lastReport).toBe(result.report);
      expect(result.report.total).toBe(6);
      expect(result.report.allPassed).toBe(true);
      expect(result.report.failures).toEqual([]);
      expect(result.state.lastReport.allPassed).toBe(true);
      expect(result.state.actionLog).toHaveLength(step + 1);
      expect(result.state.actionLog[step]?.seq).toBe(step + 1);
      expect(result.state.seqCounter).toBe(step + 1);

      if (action.type === 'VISIT') {
        if (result.record.actionType === 'RELOAD') duplicateVisits += 1;
        if (result.status === 'ERROR') invalidVisits += 1;
        if (result.status === 'OK' && result.record.actionType === 'VISIT') {
          validVisits += 1;
        }
      }
      if (
        action.type === 'CLOSE_TAB' &&
        result.status === 'OK' &&
        tabsBefore === 1
      ) {
        lastTabClosures += 1;
      }

      state = result.state;
    }

    expect(state.actionLog).toHaveLength(500);
    expect(state.lastReport.allPassed).toBe(true);
    expect(validVisits).toBeGreaterThan(0);
    expect(duplicateVisits).toBeGreaterThan(0);
    expect(invalidVisits).toBeGreaterThan(0);
    expect(lastTabClosures).toBeGreaterThan(0);
    expect(cycleModes).toEqual(new Set<'LINEAR' | 'MRU'>(['LINEAR', 'MRU']));
    expect(cycleDirections).toEqual(
      new Set<'NEXT' | 'PREV'>(['NEXT', 'PREV']),
    );
    expect(exercised).toEqual(
      new Set<EngineAction['type']>([
        'VISIT',
        'BACK',
        'FORWARD',
        'OPEN_TAB',
        'SWITCH_TAB',
        'CYCLE_TAB',
        'CLOSE_TAB',
      ]),
    );
  });
});
