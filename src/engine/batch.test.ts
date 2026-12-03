import { describe, expect, it } from 'vitest';
import { EXAMPLE_SCRIPT, resolveTabRef, runBatch } from './batch';
import { createInitialState, currentPage, getTab, historyChain } from './engine';

describe('batch execution', () => {
  it('replays the demo script with truncation and a blocked step', () => {
    const result = runBatch(createInitialState(), EXAMPLE_SCRIPT);

    expect(result.results).toHaveLength(9);
    expect(result.results.map((line) => line.status)).toEqual([
      'OK',
      'OK',
      'OK',
      'OK',
      'OK',
      'BLOCKED',
      'OK',
      'OK',
      'OK',
    ]);
    expect(result.results[4]?.message).toContain('1 forward entry removed');

    const tab1 = getTab(result.state, 'tab_1');
    expect(tab1).toBeDefined();
    if (!tab1) throw new Error('tab_1 should exist');
    expect(historyChain(tab1.history).map((node) => node.title)).toEqual([
      'Google',
      'YouTube',
      'Wikipedia',
    ]);
    expect(currentPage(tab1)?.title).toBe('YouTube');
    expect(result.state.activeTabId).toBe('tab_1');
  });

  it('reports unknown commands without changing state', () => {
    const result = runBatch(createInitialState(), 'TELEPORT mars\nVISIT github.com');

    expect(result.results[0]?.status).toBe('ERROR');
    expect(result.results[0]?.ok).toBe(false);
    expect(result.results[0]?.message).toContain('Unrecognised command');
    expect(result.results[1]?.status).toBe('OK');
    expect(result.state.tabs).toHaveLength(1);
  });

  it('resolves numeric and tab_ prefixed tab references', () => {
    expect(resolveTabRef('2')).toBe('tab_2');
    expect(resolveTabRef('tab2')).toBe('tab_2');
    expect(resolveTabRef('tab_3')).toBe('tab_3');
    expect(resolveTabRef('custom')).toBe('custom');
  });

  it('opens and closes tabs through the script', () => {
    const result = runBatch(createInitialState(), 'OPEN_TAB python.org\nCLOSE_TAB 2');
    expect(result.results[1]?.status).toBe('OK');
    expect(result.state.tabs).toHaveLength(1);
    expect(result.state.activeTabId).toBe('tab_1');
  });

  it('cycles tabs with an explicit mode', () => {
    const result = runBatch(
      createInitialState(),
      'OPEN_TAB python.org\nOPEN_TAB stackoverflow.com\nCYCLE_TAB PREV LINEAR',
    );
    const last = result.results[result.results.length - 1];
    expect(last?.status).toBe('OK');
    expect(result.state.activeTabId).toBe('tab_2');
  });
});
