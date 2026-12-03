import { X } from 'lucide-react';
import type { BrowserEngineState, EngineAction } from '../../engine';
import { NEW_TAB_URL } from '../../engine';
import TabStrip from './TabStrip';
import NavigationBar from './NavigationBar';
import PageView from './PageView';

interface BrowserShellProps {
  state: BrowserEngineState;
  onDispatch: (action: EngineAction) => void;
  onDismissError: () => void;
}

export default function BrowserShell({
  state,
  onDispatch,
  onDismissError,
}: BrowserShellProps) {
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

  return (
    <section className="min-w-0 overflow-hidden rounded-2xl border border-white/10 bg-[#0e1117] shadow-[0_40px_120px_-70px_rgba(56,189,248,0.6)]">
      <TabStrip
        tabs={state.tabs}
        activeTabId={state.activeTabId}
        mruOrder={state.mruOrder}
        onSwitchTab={(tabId) => onDispatch({ type: 'SWITCH_TAB', tabId })}
        onCloseTab={(tabId) => onDispatch({ type: 'CLOSE_TAB', tabId })}
        onOpenTab={() => onDispatch({ type: 'OPEN_TAB' })}
      />
      <NavigationBar
        canGoBack={canGoBack}
        canGoForward={canGoForward}
        currentUrl={currentUrl}
        syncKey={state.seqCounter}
        onVisit={(url) => onDispatch({ type: 'VISIT', url })}
        onBack={() => onDispatch({ type: 'BACK' })}
        onForward={() => onDispatch({ type: 'FORWARD' })}
        onReload={() => onDispatch({ type: 'VISIT', url: currentUrl })}
        onCycle={(direction, mode) => onDispatch({ type: 'CYCLE_TAB', direction, mode })}
        onOpenTab={() => onDispatch({ type: 'OPEN_TAB' })}
      />

      {state.lastError && (
        <div className="bhtce-fade flex items-start justify-between gap-3 border-b border-rose-400/20 bg-rose-500/10 px-3 py-2 text-[11px] text-rose-200">
          <span className="min-w-0 truncate" title={state.lastError}>
            {state.lastError}
          </span>
          <button
            type="button"
            onClick={onDismissError}
            aria-label="Dismiss error"
            title="Dismiss error"
            className="shrink-0 rounded p-0.5 text-rose-300/80 transition-colors hover:bg-rose-400/10 hover:text-rose-100"
          >
            <X size={12} />
          </button>
        </div>
      )}

      <PageView tab={activeTab} />

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/5 bg-[#0b0e14] px-4 py-2">
        <div className="flex min-w-0 items-center gap-2 text-[11px]">
          <span
            className={`inline-flex h-1.5 w-1.5 shrink-0 rounded-full ${
              lastRecord?.status === 'ERROR'
                ? 'bg-rose-400'
                : lastRecord?.status === 'BLOCKED'
                  ? 'bg-amber-400'
                  : 'bg-emerald-400'
            }`}
          />
          <span className="truncate text-slate-300" title={lastRecord?.message}>
            {lastRecord?.message ?? 'Ready — every action runs the consistency engine.'}
          </span>
        </div>
        <span
          className={`shrink-0 text-[10px] ${
            failedChecks === 0 ? 'text-emerald-400/90' : 'text-rose-400'
          }`}
        >
          {lastRecord
            ? `${lastRecord.invariantSummary.passed}/${lastRecord.invariantSummary.total} checks`
            : '6/6 checks'}
        </span>
      </div>
    </section>
  );
}
