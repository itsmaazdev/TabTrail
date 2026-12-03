import { useCallback, useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import type { HistoryNode } from '../../types/engine';
import type { BrowserEngineState, CycleDirection, CycleMode, EngineAction } from '../../engine';
import { NEW_TAB_URL, readHistoryChain } from '../../engine';
import type { ThemeId } from '../../lib/useTheme';
import TabStrip from './TabStrip';
import NavigationBar from './NavigationBar';
import PageView from './PageView';
import type { NavDirection } from './PageView';
import TabCycleHud from './TabCycleHud';

interface BrowserShellProps {
  state: BrowserEngineState;
  onDispatch: (action: EngineAction) => void;
  onDismissError: () => void;
  cycleMode?: CycleMode;
  onChangeCycleMode?: (mode: CycleMode) => void;
  isPreview?: boolean;
  theme?: ThemeId;
}

interface PrunedTrail {
  tabId: string;
  seq: number;
  nodes: HistoryNode[];
}

interface CycleHudState {
  visible: boolean;
  mode: CycleMode;
  direction: CycleDirection;
}

export default function BrowserShell({
  state,
  onDispatch,
  onDismissError,
  cycleMode: controlledMode,
  onChangeCycleMode,
  isPreview = false,
  theme = 'precision',
}: BrowserShellProps) {
  const [localCycleMode, setLocalCycleMode] = useState<CycleMode>('LINEAR');
  const cycleMode = controlledMode ?? localCycleMode;
  const setCycleMode = onChangeCycleMode ?? setLocalCycleMode;

  const prevStateRef = useRef<BrowserEngineState>(state);
  const [prunedTrail, setPrunedTrail] = useState<PrunedTrail | null>(null);
  const [hud, setHud] = useState<CycleHudState>({
    visible: false,
    mode: cycleMode,
    direction: 'NEXT',
  });
  const hudTimerRef = useRef<number | null>(null);

  const triggerCycle = useCallback(
    (direction: CycleDirection, mode: CycleMode) => {
      onDispatch({ type: 'CYCLE_TAB', direction, mode });
      setHud({ visible: true, mode, direction });
      if (hudTimerRef.current !== null) {
        window.clearTimeout(hudTimerRef.current);
      }
      hudTimerRef.current = window.setTimeout(() => {
        setHud((prev) => ({ ...prev, visible: false }));
      }, 1200);
    },
    [onDispatch],
  );

  useEffect(() => {
    return () => {
      if (hudTimerRef.current !== null) {
        window.clearTimeout(hudTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) {
        return;
      }
      if (!event.altKey || event.ctrlKey || event.metaKey) return;

      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        onDispatch({ type: 'BACK' });
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        onDispatch({ type: 'FORWARD' });
      } else if (event.key.toLowerCase() === 't') {
        event.preventDefault();
        onDispatch({ type: 'OPEN_TAB' });
      } else if (event.key.toLowerCase() === 'w') {
        event.preventDefault();
        onDispatch({ type: 'CLOSE_TAB', tabId: state.activeTabId });
      } else if (event.key === '[') {
        event.preventDefault();
        triggerCycle('PREV', cycleMode);
      } else if (event.key === ']') {
        event.preventDefault();
        triggerCycle('NEXT', cycleMode);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [cycleMode, onDispatch, state.activeTabId, triggerCycle]);

  useEffect(() => {
    const prev = prevStateRef.current;
    const last = state.actionLog[state.actionLog.length - 1];

    if (prev.seqCounter !== state.seqCounter && last) {
      if (last.actionType === 'VISIT' && last.truncatedCount > 0 && last.tabId) {
        const prevTab = prev.tabs.find((t) => t.id === last.tabId);
        if (prevTab && prevTab.history.currentId) {
          const prevChain = readHistoryChain(prevTab.history);
          const idx = prevChain.findIndex((n) => n.id === prevTab.history.currentId);
          const removed = idx >= 0 ? prevChain.slice(idx + 1) : [];
          if (removed.length > 0) {
            setPrunedTrail({ tabId: last.tabId, seq: last.seq, nodes: removed });
          }
        }
      } else {
        setPrunedTrail(null);
      }
    }

    prevStateRef.current = state;
  }, [state]);

  const activeTab = state.tabs.find((tab) => tab.id === state.activeTabId);
  const page =
    activeTab && activeTab.history.currentId
      ? (activeTab.history.nodes[activeTab.history.currentId] ?? null)
      : null;
  const canGoBack = Boolean(page?.prevId && activeTab?.history.nodes[page.prevId]);
  const canGoForward = Boolean(page?.nextId && activeTab?.history.nodes[page.nextId]);
  const currentUrl = page?.url ?? NEW_TAB_URL;
  const lastRecord = state.actionLog[state.actionLog.length - 1];
  const failedChecks = lastRecord?.invariantSummary.failed ?? 0;

  const activePrunedNodes =
    prunedTrail && prunedTrail.tabId === state.activeTabId ? prunedTrail.nodes : [];

  const progressTrigger =
    lastRecord && (lastRecord.actionType === 'VISIT' || lastRecord.actionType === 'RELOAD')
      ? lastRecord.seq
      : 0;

  const navDirection: NavDirection =
    lastRecord?.actionType === 'BACK'
      ? 'BACK'
      : lastRecord?.actionType === 'FORWARD'
        ? 'FORWARD'
        : lastRecord?.actionType === 'VISIT' || lastRecord?.actionType === 'RELOAD'
          ? 'VISIT'
          : 'SWITCH';

  function handleJumpSteps(delta: number) {
    if (isPreview || delta === 0) return;
    const action: EngineAction = delta < 0 ? { type: 'BACK' } : { type: 'FORWARD' };
    const steps = Math.abs(delta);
    for (let i = 0; i < steps; i += 1) {
      onDispatch(action);
    }
  }

  return (
    <section
      className={`theme-panel min-w-0 overflow-hidden border border-line bg-surface-1 ${
        theme === 'bento' ? 'rounded-2xl' : 'rounded-[var(--radius-lg)]'
      }`}
    >
      {theme === 'bento' && (
        <div className="flex items-center justify-between border-b border-line bg-well px-4 py-2.5">
          <div className="flex items-center gap-2" aria-hidden="true">
            <span className="h-3 w-3 rounded-full bg-[#FF5F57]" />
            <span className="h-3 w-3 rounded-full bg-[#FEBC2E]" />
            <span className="h-3 w-3 rounded-full bg-[#28C840]" />
          </div>
          <span className="font-mono text-xs text-ink-3">TabTrail — Browser Engine</span>
          <span className="w-12" aria-hidden="true" />
        </div>
      )}

      {/* Window Scope: Tabs, New Tab, Linear/MRU switcher, Cycle controls, Animated MRU Stack */}
      <TabStrip
        tabs={state.tabs}
        activeTabId={state.activeTabId}
        mruOrder={state.mruOrder}
        cycleMode={cycleMode}
        onChangeCycleMode={setCycleMode}
        onCycle={triggerCycle}
        onSwitchTab={(tabId) => onDispatch({ type: 'SWITCH_TAB', tabId })}
        onCloseTab={(tabId) => onDispatch({ type: 'CLOSE_TAB', tabId })}
        onOpenTab={() => onDispatch({ type: 'OPEN_TAB' })}
      />

      {/* Page Scope: Back, Forward, Reload, Smart URL Address Bar */}
      <NavigationBar
        canGoBack={canGoBack}
        canGoForward={canGoForward}
        currentUrl={currentUrl}
        syncKey={state.seqCounter}
        progressTrigger={progressTrigger}
        showWindowControls={false}
        onVisit={(url) => onDispatch({ type: 'VISIT', url })}
        onBack={() => onDispatch({ type: 'BACK' })}
        onForward={() => onDispatch({ type: 'FORWARD' })}
        onReload={() => onDispatch({ type: 'VISIT', url: currentUrl })}
        onCycle={triggerCycle}
        onOpenTab={() => onDispatch({ type: 'OPEN_TAB' })}
      />

      {state.lastError && (
        <div className="bhtce-fade flex items-start justify-between gap-3 border-b border-fail/25 bg-fail/10 px-3.5 py-2 text-xs text-fail">
          <span className="min-w-0 truncate" title={state.lastError}>
            {state.lastError}
          </span>
          <button
            type="button"
            onClick={onDismissError}
            aria-label="Dismiss error"
            title="Dismiss error"
            className="shrink-0 rounded p-0.5 text-fail/80 transition-colors hover:bg-fail/15 hover:text-fail"
          >
            <X size={13} aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Interactive Page Viewport + Node-and-Edge Doubly-Linked List Canvas */}
      <PageView
        tab={activeTab}
        navDirection={navDirection}
        prunedNodes={activePrunedNodes}
        prunedSeq={prunedTrail?.seq ?? 0}
        onDismissPruned={() => setPrunedTrail(null)}
        onJumpSteps={handleJumpSteps}
        onQuickVisit={(url) => onDispatch({ type: 'VISIT', url })}
      />

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-well px-4 py-2 text-xs">
        <div className="flex min-w-0 items-center gap-2">
          <span
            className={`inline-flex h-2 w-2 shrink-0 rounded-full ${
              lastRecord?.status === 'ERROR'
                ? 'bg-fail'
                : lastRecord?.status === 'BLOCKED'
                  ? 'bg-warn'
                  : 'bg-pass'
            }`}
          />
          <span className="truncate text-ink-2" title={lastRecord?.message}>
            {lastRecord?.message ?? 'Ready — every action runs the consistency engine.'}
          </span>
        </div>
        <span
          className={`shrink-0 font-mono tabular-nums ${
            failedChecks === 0 ? 'text-pass' : 'text-fail'
          }`}
        >
          {lastRecord
            ? `${lastRecord.invariantSummary.passed}/${lastRecord.invariantSummary.total} checks`
            : '6/6 checks'}
        </span>
      </div>

      {/* Floating Tab-Cycle HUD (Alt+[ / Alt+] or Cycle buttons) */}
      <TabCycleHud
        visible={hud.visible}
        tabs={state.tabs}
        mruOrder={state.mruOrder}
        activeTabId={state.activeTabId}
        mode={hud.mode}
        direction={hud.direction}
      />
    </section>
  );
}
