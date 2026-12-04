import { useMemo, useState } from 'react';
import { Activity, Layers, PanelRightClose, ShieldCheck, Terminal } from 'lucide-react';
import type {
  BrowserEngineState,
  EngineAction,
  ScriptRunOutcome,
} from '../../engine';
import { runConsistencyChecks } from '../../engine';
import ActionLogPanel from './ActionLogPanel';
import ConsistencyPanel from './ConsistencyPanel';
import StatePanel from './StatePanel';
import BatchConsole from './BatchConsole';

export type InspectorTab = 'log' | 'consistency' | 'state' | 'batch';

interface InspectorPanelProps {
  state: BrowserEngineState;
  onDispatch: (action: EngineAction) => void;
  onRunScript: (script: string) => ScriptRunOutcome;
  defaultTab?: InspectorTab;
  snapshots?: Record<number, BrowserEngineState>;
  previewSeq?: number | null;
  onPreviewSeq?: (seq: number | null) => void;
  onCollapse?: () => void;
}

const PANEL_BUTTON =
  'inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap';
const PANEL_ACTIVE = 'bg-[var(--accent-plum)] text-white shadow-2xs';
const PANEL_IDLE =
  'text-[var(--text-secondary)] hover:bg-[var(--bg-pill-lavender)] hover:text-[var(--text-plum)]';

export default function InspectorPanel({
  state,
  onDispatch,
  onRunScript,
  defaultTab = 'log',
  snapshots,
  previewSeq = null,
  onPreviewSeq,
  onCollapse,
}: InspectorPanelProps) {
  const [panel, setPanel] = useState<InspectorTab>(defaultTab);

  const report = useMemo(() => {
    const last = state.actionLog[state.actionLog.length - 1];
    return runConsistencyChecks(
      state,
      last && last.status === 'OK' ? last.actionType : undefined,
    );
  }, [state]);

  return (
    <aside className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-[var(--studio-card-shadow)] xl:sticky xl:top-20 xl:max-h-[calc(100vh-6.25rem)]">
      {/* Top Segmented Pill Tabs */}
      <div className="flex items-center justify-between gap-1.5 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2.5">
        <div
          role="tablist"
          aria-label="Inspector views"
          className="flex min-w-0 items-center gap-0.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-0.5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={panel === 'log'}
            onClick={() => setPanel('log')}
            className={`${PANEL_BUTTON} ${panel === 'log' ? PANEL_ACTIVE : PANEL_IDLE}`}
          >
            <Activity size={11} aria-hidden="true" />
            <span>Log</span>
            <span
              className={`font-editorial-mono text-[10px] tabular-nums ${
                panel === 'log' ? 'text-white/85' : 'text-[var(--text-muted)]'
              }`}
            >
              {state.actionLog.length}
            </span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={panel === 'consistency'}
            onClick={() => setPanel('consistency')}
            className={`${PANEL_BUTTON} ${panel === 'consistency' ? PANEL_ACTIVE : PANEL_IDLE}`}
          >
            <ShieldCheck size={11} aria-hidden="true" />
            <span>Checks</span>
            <span
              className={`font-editorial-mono text-[10px] tabular-nums ${
                panel === 'consistency'
                  ? 'text-white/90'
                  : report.failedCount === 0
                    ? 'text-[var(--studio-mint-text)]'
                    : 'text-fail'
              }`}
            >
              {report.passedCount}/{report.total}
            </span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={panel === 'state'}
            onClick={() => setPanel('state')}
            className={`${PANEL_BUTTON} ${panel === 'state' ? PANEL_ACTIVE : PANEL_IDLE}`}
          >
            <Layers size={11} aria-hidden="true" />
            <span>State</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={panel === 'batch'}
            onClick={() => setPanel('batch')}
            className={`${PANEL_BUTTON} ${panel === 'batch' ? PANEL_ACTIVE : PANEL_IDLE}`}
          >
            <Terminal size={11} aria-hidden="true" />
            <span>Batch</span>
          </button>
        </div>

        {onCollapse && (
          <button
            type="button"
            onClick={onCollapse}
            aria-label="Collapse inspector"
            title="Collapse inspector drawer"
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-[var(--text-muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-plum)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          >
            <PanelRightClose size={13} aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Independent Scrollable Inspector Content */}
      <div className="bhtce-scroll min-h-0 flex-1 overflow-y-auto">
        {panel === 'log' && (
          <ActionLogPanel
            records={state.actionLog}
            snapshots={snapshots}
            previewSeq={previewSeq}
            onPreviewSeq={onPreviewSeq}
          />
        )}
        {panel === 'consistency' && (
          <ConsistencyPanel
            invariants={report.results}
            onRepair={() => onDispatch({ type: 'REPAIR_STATE' })}
            onInjectFault={(fault) => onDispatch({ type: 'INJECT_FAULT', fault })}
          />
        )}
        {panel === 'state' && <StatePanel state={state} />}
        {panel === 'batch' && <BatchConsole onRun={onRunScript} />}
      </div>
    </aside>
  );
}
