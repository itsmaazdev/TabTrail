import { describe, expect, it } from 'vitest';
import type { ActionResult, EngineState } from '../types/engine';
import {
  canGoBack,
  canGoForward,
  closeTab,
  createInitialState,
  currentPage,
  cycleTab,
  getActiveTab,
  goBack,
  goForward,
  historyChain,
  injectFault,
  openTab,
  repairState,
  resetState,
  switchTab,
  visit,
} from './engine';
import { checkInvariants } from './invariants';
import { parseState, serializeState } from './persistence';

const ok = (result: ActionResult): EngineState => {
  expect(result.status).toBe('OK');
  expect(result.invariants.every((item) => item.passed)).toBe(true);
  return result.state;
};

const titles = (state: EngineState): string[] => {
  const tab = getActiveTab(state);
  return tab ? historyChain(tab.history).map((node) => node.title) : [];
};

const activeTitle = (state: EngineState): string => currentPage(getActiveTab(state))?.title ?? '';

describe('engine bootstrap', () => {
  it('starts with one New Tab and a fully passing report', () => {
    const state = createInitialState();
    expect(state.tabs).toHaveLength(1);
    expect(state.activeTabId).toBe('tab_1');
    expect(state.mruOrder).toEqual(['tab_1']);
    expect(state.actionLog).toHaveLength(0);

    const report = checkInvariants(state, { actionType: 'RESET', status: 'OK' });
    expect(report).toHaveLength(6);
    expect(report.every((item) => item.passed)).toBe(true);
  });
});

describe('VISIT', () => {
  it('normalizes bare domains and appends a node with a friendly title', () => {
    const result = visit(createInitialState(), '  github.com  ');
    expect(result.status).toBe('OK');
    expect(result.record.actionType).toBe('VISIT');
    expect(result.record.seq).toBe(1);

    const page = currentPage(getActiveTab(result.state));
    expect(page?.url).toBe('https://github.com/');
    expect(page?.title).toBe('GitHub');
    expect(result.invariants.every((item) => item.passed)).toBe(true);
  });

  it('logs a RELOAD instead of duplicating the current URL', () => {
    let state = ok(visit(createInitialState(), 'github.com'));
    const before = titles(state).length;

    const reload = visit(state, 'github.com');
    expect(reload.status).toBe('OK');
    expect(reload.record.actionType).toBe('RELOAD');
    expect(reload.message).toContain('no duplicate');
    state = reload.state;
    expect(titles(state)).toHaveLength(before);
  });

  it('rejects empty, malformed and unsupported URLs without mutating state', () => {
    const state = createInitialState();
    const empty = visit(state, '   ');
    expect(empty.status).toBe('ERROR');
    expect(empty.state.tabs).toEqual(state.tabs);
    expect(empty.state.actionLog).toHaveLength(state.actionLog.length + 1);
    expect(empty.record.status).toBe('ERROR');

    const malformed = visit(state, 'not a url at all');
    expect(malformed.status).toBe('ERROR');

    const mailto = visit(state, 'mailto:hello@example.com');
    expect(mailto.status).toBe('ERROR');
    expect(mailto.message).toContain('Unsupported URL scheme');
  });

  it('truncates forward history after navigating back', () => {
    let state = ok(visit(createInitialState(), 'google.com'));
    state = ok(visit(state, 'youtube.com'));
    state = ok(visit(state, 'github.com'));
    state = ok(goBack(state));
    expect(activeTitle(state)).toBe('YouTube');

    const truncated = visit(state, 'wikipedia.org');
    expect(truncated.status).toBe('OK');
    expect(truncated.truncatedCount).toBe(1);
    expect(truncated.message).toContain('1 forward entry removed');

    state = truncated.state;
    expect(titles(state)).toEqual(['Google', 'YouTube', 'Wikipedia']);
    expect(activeTitle(state)).toBe('Wikipedia');
    expect(canGoForward(getActiveTab(state))).toBe(false);
  });

  it('drops every reachable forward node after several Back steps', () => {
    let state = ok(visit(createInitialState(), 'google.com'));
    state = ok(visit(state, 'youtube.com'));
    state = ok(visit(state, 'github.com'));
    state = ok(goBack(state));
    state = ok(goBack(state));
    expect(activeTitle(state)).toBe('Google');

    const truncated = visit(state, 'wikipedia.org');
    expect(truncated.truncatedCount).toBe(2);
    expect(titles(truncated.state)).toEqual(['Google', 'Wikipedia']);
  });
});

describe('BACK and FORWARD', () => {
  it('blocks Back at the start and Forward at the tail without crashing', () => {
    const state = ok(visit(createInitialState(), 'google.com'));

    const back = goBack(state);
    expect(back.status).toBe('BLOCKED');
    expect(back.message).toBe('Already at start of history');
    expect(back.state.tabs).toEqual(state.tabs);
    expect(back.record.status).toBe('BLOCKED');

    const forward = goForward(state);
    expect(forward.status).toBe('BLOCKED');
    expect(forward.message).toBe('No forward history available');
  });

  it('moves the current pointer over existing nodes', () => {
    let state = ok(visit(createInitialState(), 'google.com'));
    state = ok(visit(state, 'youtube.com'));
    state = ok(goBack(state));
    expect(activeTitle(state)).toBe('Google');
    state = ok(goForward(state));
    expect(activeTitle(state)).toBe('YouTube');
  });
});

describe('tabs', () => {
  it('keeps each tab history independent', () => {
    let state = ok(visit(createInitialState(), 'google.com'));
    state = ok(openTab(state, 'python.org'));
    expect(state.activeTabId).toBe('tab_2');

    const before = titles(state).length;
    state = ok(visit(state, 'wikipedia.org'));
    expect(titles(state)).toHaveLength(before + 1);

    state = ok(switchTab(state, 'tab_1'));
    expect(titles(state)).toEqual(['Google']);
    expect(state.mruOrder[0]).toBe('tab_1');
  });

  it('rejects switching to a missing tab', () => {
    const result = switchTab(createInitialState(), 'tab_99');
    expect(result.status).toBe('ERROR');
    expect(result.message).toContain('does not exist');
  });

  it('replaces the last tab with a fresh New Tab', () => {
    const before = createInitialState();
    const closed = closeTab(before);
    expect(closed.status).toBe('OK');
    expect(closed.state.tabs).toHaveLength(1);
    expect(closed.state.tabs[0]?.id).not.toBe(before.activeTabId);
    expect(closed.state.activeTabId).toBe(closed.state.tabs[0]?.id);
    expect(closed.invariants.every((item) => item.passed)).toBe(true);
  });

  it('moves focus to the most recent remaining tab when closing the active one', () => {
    let state = ok(openTab(createInitialState()));
    state = ok(openTab(state));
    state = ok(switchTab(state, 'tab_2'));
    const closed = closeTab(state);
    expect(closed.state.tabs).toHaveLength(2);
    expect(closed.state.activeTabId).toBe('tab_3');
  });
});

describe('tab cycling', () => {
  const threeTabs = (): EngineState => {
    let state = ok(openTab(createInitialState(), 'python.org'));
    state = ok(openTab(state, 'stackoverflow.com'));
    return ok(switchTab(state, 'tab_1'));
  };

  it('wraps circularly in linear mode', () => {
    const state = threeTabs();
    expect(cycleTab(state, 'PREV', 'LINEAR').state.activeTabId).toBe('tab_3');
    expect(cycleTab(state, 'NEXT', 'LINEAR').state.activeTabId).toBe('tab_2');
  });

  it('cycles in MRU order', () => {
    const state = threeTabs();
    expect(state.mruOrder).toEqual(['tab_1', 'tab_3', 'tab_2']);
    const next = cycleTab(state, 'NEXT', 'MRU');
    expect(next.status).toBe('OK');
    expect(next.state.activeTabId).toBe('tab_3');
  });

  it('blocks cycling with a single tab', () => {
    const single = cycleTab(createInitialState(), 'NEXT', 'LINEAR');
    expect(single.status).toBe('BLOCKED');
    expect(single.message).toContain('Only one tab open');
  });
});

describe('consistency engine', () => {
  const twoPageState = (): EngineState => {
    let state = ok(visit(createInitialState(), 'google.com'));
    state = ok(visit(state, 'youtube.com'));
    return state;
  };

  it('fails on an orphan node and repairs it', () => {
    const faulty = injectFault(twoPageState(), 'ORPHAN_NODE');
    expect(faulty.status).toBe('OK');
    expect(faulty.invariants.find((item) => item.id === 'INV_DLL_SYMMETRY')?.passed).toBe(false);
    expect(faulty.record.invariantSummary.failed).toBeGreaterThan(0);

    const repaired = repairState(faulty.state);
    expect(repaired.status).toBe('OK');
    expect(repaired.invariants.every((item) => item.passed)).toBe(true);
  });

  it('fails on a dangling active tab and repairs it', () => {
    const faulty = injectFault(twoPageState(), 'DANGLING_ACTIVE');
    expect(faulty.invariants.find((item) => item.id === 'INV_ACTIVE_TAB_EXISTS')?.passed).toBe(false);

    const repaired = repairState(faulty.state);
    expect(repaired.invariants.every((item) => item.passed)).toBe(true);
    expect(repaired.state.tabs.some((tab) => tab.id === repaired.state.activeTabId)).toBe(true);
  });

  it('fails on a pointer cycle and repairs it', () => {
    const faulty = injectFault(twoPageState(), 'CYCLE');
    expect(faulty.invariants.find((item) => item.id === 'INV_DLL_SYMMETRY')?.passed).toBe(false);

    const repaired = repairState(faulty.state);
    expect(repaired.invariants.every((item) => item.passed)).toBe(true);

    const tab = getActiveTab(repaired.state);
    expect(tab).toBeDefined();
    expect(canGoBack(tab)).toBe(true);
    expect(canGoForward(tab)).toBe(false);
  });

  it('runs the checks after a blocked action too', () => {
    const state = createInitialState();
    const blocked = goForward(state);
    expect(blocked.record.status).toBe('BLOCKED');
    expect(blocked.invariants).toHaveLength(6);
    expect(blocked.record.invariantSummary.total).toBe(6);
  });
});

describe('reset and action log', () => {
  it('resets tabs while preserving the append-only log', () => {
    const state = ok(visit(createInitialState(), 'google.com'));
    const before = state.actionLog.length;
    const reset = resetState(state);
    expect(reset.status).toBe('OK');
    expect(reset.state.tabs).toHaveLength(1);
    expect(reset.state.actionLog).toHaveLength(before + 1);
    expect(reset.state.actionLog[reset.state.actionLog.length - 1]?.actionType).toBe('RESET');
    expect(reset.state.seqCounter).toBe(reset.record.seq);
  });

  it('keeps sequence numbers strictly increasing by 1', () => {
    let state = ok(visit(createInitialState(), 'google.com'));
    state = ok(visit(state, 'youtube.com'));
    state = ok(goBack(state));
    state = ok(visit(state, 'wikipedia.org'));
    state = ok(openTab(state));
    state = ok(closeTab(state));

    state.actionLog.forEach((record, index) => {
      expect(record.seq).toBe(index + 1);
    });
    expect(state.actionLog).toHaveLength(6);
  });

  it('round-trips through persistence and rejects invalid snapshots', () => {
    const state = ok(visit(createInitialState(), 'github.com'));
    expect(parseState(serializeState(state))).toEqual(state);
    expect(parseState(null)).toBeNull();
    expect(parseState('{not json')).toBeNull();
    expect(parseState(JSON.stringify({ version: 2, state }))).toBeNull();
  });
});
