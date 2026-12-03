// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { resolveSmartUrl } from './NavigationBar';
import BrowserShell from './BrowserShell';
import CommandPalette from './CommandPalette';
import ActionLogPanel from '../inspector/ActionLogPanel';
import BatchConsole from '../inspector/BatchConsole';
import { createInitialState, dispatchEngineAction, runCommandScript } from '../../engine';

afterEach(cleanup);

describe('Workspace refactor', () => {
  it('auto-normalizes bare single-word domains and localhost while preserving malformed URLs', () => {
    expect(resolveSmartUrl('google')).toBe('google.com');
    expect(resolveSmartUrl('localhost')).toBe('http://localhost');
    expect(resolveSmartUrl('localhost:5173')).toBe('http://localhost:5173');
    expect(resolveSmartUrl('127.0.0.1:8080')).toBe('http://127.0.0.1:8080');
    expect(resolveSmartUrl('github.com')).toBe('github.com');
    expect(resolveSmartUrl('http://')).toBe('http://');
    expect(resolveSmartUrl('   ')).toBe('   ');
  });

  it('renders interactive simulated page viewport and dispatches VISIT when clicking page links', () => {
    const onDispatch = vi.fn();
    const state = dispatchEngineAction(createInitialState(), {
      type: 'VISIT',
      url: 'google.com',
    }).state;

    render(<BrowserShell state={state} onDispatch={onDispatch} onDismissError={vi.fn()} />);

    expect(screen.getByPlaceholderText(/Search Google inside simulator/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Open site/i })).toHaveAttribute(
      'href',
      'https://google.com/',
    );

    fireEvent.click(screen.getByText(/Wikipedia — Doubly linked list/i));
    expect(onDispatch).toHaveBeenCalledWith({ type: 'VISIT', url: 'wikipedia.org' });
  });

  it('renders pruned ghost nodes after BACK -> VISIT and allows clicking DLL nodes to jump', () => {
    const onDispatch = vi.fn();
    let state = createInitialState();
    state = runCommandScript(state, 'VISIT google.com\nVISIT youtube.com\nBACK').state;

    const { rerender } = render(
      <BrowserShell state={state} onDispatch={onDispatch} onDismissError={vi.fn()} />,
    );

    // Click the first node (about:newtab) from youtube -> google (index 1 -> index 0 => 1 BACK)
    const newTabNodeBtn = screen.getByTitle(/Jump 1 step\(s\) back to New Tab/i);
    fireEvent.click(newTabNodeBtn);
    expect(onDispatch).toHaveBeenCalledWith({ type: 'BACK' });

    // Next VISIT truncates youtube.com -> BrowserShell renders pruned ghost node
    const nextState = dispatchEngineAction(state, { type: 'VISIT', url: 'wikipedia.org' }).state;
    rerender(
      <BrowserShell state={nextState} onDispatch={onDispatch} onDismissError={vi.fn()} />,
    );

    expect(screen.getByText(/Forward history pruned/i)).toBeInTheDocument();
    expect(screen.getByText('PRUNED')).toBeInTheDocument();
  });

  it('shows interactive state diff, invariant highlights, and time-travel preview in ActionLogPanel', () => {
    const s0 = createInitialState();
    const s1 = dispatchEngineAction(s0, { type: 'VISIT', url: 'github.com' }).state;
    const s2 = dispatchEngineAction(s1, { type: 'OPEN_TAB', url: 'react.dev' }).state;

    const onPreviewSeq = vi.fn();
    render(
      <ActionLogPanel
        records={s2.actionLog}
        snapshots={{ 0: s0, 1: s1, 2: s2 }}
        previewSeq={null}
        onPreviewSeq={onPreviewSeq}
      />,
    );

    // Click seq 1 row
    fireEvent.click(screen.getByText(/Visited "GitHub"/i));
    expect(screen.getByText(/State diff \(seq 0 → seq 1\)/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Time-travel preview/i }));
    expect(onPreviewSeq).toHaveBeenCalledWith(1);
  });

  it('triggers invalid URL demo from BatchConsole', () => {
    const state = createInitialState();
    const onRun = vi.fn((script: string) => runCommandScript(state, script));

    render(<BatchConsole onRun={onRun} />);

    fireEvent.click(screen.getByRole('button', { name: /Test Invalid URL/i }));
    expect(onRun).toHaveBeenCalledTimes(1);
    expect(screen.getByText(/3 lines|0\/3 succeeded/i)).toBeInTheDocument();
  });

  it('triggers Floating Tab-Cycle HUD and keyboard shortcuts outside inputs', () => {
    const onDispatch = vi.fn();
    let state = createInitialState();
    state = runCommandScript(state, 'VISIT google.com\nNEW_TAB github.com').state;

    render(<BrowserShell state={state} onDispatch={onDispatch} onDismissError={vi.fn()} />);

    // Alt+] triggers CYCLE_TAB NEXT and reveals Floating Tab-Cycle HUD
    fireEvent.keyDown(window, { key: ']', altKey: true });
    expect(onDispatch).toHaveBeenCalledWith({
      type: 'CYCLE_TAB',
      direction: 'NEXT',
      mode: 'LINEAR',
    });
    expect(screen.getByText(/Tab Cycle Ring/i)).toBeInTheDocument();

    // Alt+ArrowLeft outside input dispatches BACK
    fireEvent.keyDown(window, { key: 'ArrowLeft', altKey: true });
    expect(onDispatch).toHaveBeenCalledWith({ type: 'BACK' });

    // Events inside input should be ignored
    onDispatch.mockClear();
    const input = screen.getByLabelText('Address bar');
    fireEvent.keyDown(input, { key: '[', altKey: true });
    expect(onDispatch).not.toHaveBeenCalled();
  });

  it('executes Visit URL, Presets, and Fault Injection from Spotlight CommandPalette', () => {
    const state = createInitialState();
    const onVisitUrl = vi.fn();
    const onRunPreset = vi.fn();
    const onInjectFault = vi.fn();
    const onClose = vi.fn();

    render(
      <CommandPalette
        open
        onClose={onClose}
        tabs={state.tabs}
        activeTabId={state.activeTabId}
        onSwitchTab={vi.fn()}
        onVisitUrl={onVisitUrl}
        onRunPreset={onRunPreset}
        onInjectFault={onInjectFault}
        onRepair={vi.fn()}
        onReset={vi.fn()}
      />,
    );

    const search = screen.getByLabelText('Command palette search');
    fireEvent.change(search, { target: { value: 'google' } });
    fireEvent.keyDown(search, { key: 'Enter' });
    expect(onVisitUrl).toHaveBeenCalledWith('google.com');
    expect(onClose).toHaveBeenCalledTimes(1);

    fireEvent.change(search, { target: { value: 'Orphan node' } });
    fireEvent.click(screen.getByText(/Inject Fault: Orphan node/i));
    expect(onInjectFault).toHaveBeenCalledWith('ORPHAN_NODE');

    fireEvent.change(search, { target: { value: 'Forward Branch' } });
    fireEvent.click(screen.getByText(/Load preset: Forward Branch Truncation/i));
    expect(onRunPreset).toHaveBeenCalledWith('forward-truncation');
  });
});
