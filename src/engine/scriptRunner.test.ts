import { describe, expect, it } from 'vitest';
import type { BrowserEngineState } from './contract';
import { createInitialState, readHistoryChain } from './browserEngine';
import { loadBrowserState, parseBrowserState, saveBrowserState } from './persistence';
import { runCommandScript } from './scriptRunner';

function titles(state: BrowserEngineState): string[] {
  const tab = state.tabs.find((item) => item.id === state.activeTabId);
  return tab ? readHistoryChain(tab.history).map((node) => node.title) : [];
}

describe('runCommandScript', () => {
  it('executes sequentially against rolling state and resolves indices at execution time', () => {
    const script = [
      'NEW_TAB python.org',
      'NEW_TAB example.com',
      'CLOSE 1',
      'SWITCH 1',
    ].join('\n');

    const outcome = runCommandScript(createInitialState(), script);

    expect(outcome.lines.map((line) => line.status)).toEqual(['OK', 'OK', 'OK', 'OK']);
    expect(outcome.state.tabs.map((tab) => tab.id)).toEqual(['tab_2', 'tab_3']);
    expect(outcome.state.activeTabId).toBe('tab_2');
    expect(titles(outcome.state)).toEqual(['Python Docs']);
    expect(outcome.state.actionLog).toHaveLength(4);
  });

  it('reports syntax-error lines while still executing valid lines in order', () => {
    const script = [
      '# comment',
      'VISIT github.com',
      'SWITCH 0',
      'VISIT youtube.com',
    ].join('\n');

    const outcome = runCommandScript(createInitialState(), script);
    expect(outcome.lines).toHaveLength(3);

    expect(outcome.lines[0]?.lineNumber).toBe(2);
    expect(outcome.lines[0]?.status).toBe('OK');
    expect(outcome.lines[1]?.lineNumber).toBe(3);
    expect(outcome.lines[1]?.status).toBe('SYNTAX_ERROR');
    expect(outcome.lines[1]?.message).toContain('1-based');
    expect(outcome.lines[2]?.lineNumber).toBe(4);
    expect(outcome.lines[2]?.status).toBe('OK');

    expect(titles(outcome.state)).toEqual(['New Tab', 'GitHub', 'YouTube']);
  });

  it('records engine errors and blocked actions in the trace', () => {
    const script = ['BACK', 'VISIT javascript:alert(1)', 'VISIT example.com'].join('\n');
    const outcome = runCommandScript(createInitialState(), script);

    expect(outcome.lines.map((line) => line.status)).toEqual(['BLOCKED', 'ERROR', 'OK']);
    expect(outcome.state.actionLog).toHaveLength(3);
    expect(outcome.state.lastError).toBeNull();
    expect(titles(outcome.state)).toEqual(['New Tab', 'Example Domain']);
  });

  it('surfaces out-of-range tab indices while later lines still run', () => {
    const script = ['SWITCH 99', 'VISIT github.com', 'CLOSE 99', 'SWITCH 1'].join('\n');
    const outcome = runCommandScript(createInitialState(), script);

    expect(outcome.lines.map((line) => line.status)).toEqual([
      'ERROR',
      'OK',
      'ERROR',
      'OK',
    ]);
    expect(outcome.lines[0]?.message).toContain('Tab index 99 does not exist');
    expect(outcome.lines[2]?.message).toContain('Tab index 99 does not exist');
    expect(titles(outcome.state)).toEqual(['New Tab', 'GitHub']);
    expect(outcome.state.activeTabId).toBe('tab_1');
    expect(outcome.state.lastReport.allPassed).toBe(true);
  });

  it('handles empty, comment-only and malformed scripts without throwing', () => {
    const empty = runCommandScript(createInitialState(), '# nothing\n\n');
    expect(empty.lines).toEqual([]);
    expect(empty.state.tabs[0]?.id).toBe('tab_1');

    expect(() => runCommandScript(createInitialState(), '\u0000')).not.toThrow();
  });
});

describe('browser state persistence', () => {
  it('round-trips a valid v1 envelope', () => {
    const state: BrowserEngineState = { ...createInitialState(), lastError: 'boom' };
    const envelope = JSON.stringify({ version: 1, state, savedAt: Date.now() });

    expect(parseBrowserState(envelope)).toEqual(state);
  });

  it('rejects missing, malformed, wrong-version and invalid snapshots', () => {
    const state = createInitialState();

    expect(parseBrowserState(null)).toBeNull();
    expect(parseBrowserState('{oops')).toBeNull();
    expect(parseBrowserState(JSON.stringify({ version: 2, state }))).toBeNull();
    expect(parseBrowserState(JSON.stringify({ version: 1, state: { tabs: 'nope' } }))).toBeNull();
    expect(
      parseBrowserState(JSON.stringify({ version: 1, state: { ...state, lastError: 5 } })),
    ).toBeNull();
  });

  it('is a safe no-op when storage is unavailable', () => {
    expect(loadBrowserState()).toBeNull();
    expect(() => saveBrowserState(createInitialState())).not.toThrow();
  });
});
