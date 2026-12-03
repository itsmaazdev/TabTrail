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
  'inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] border px-2.5 py-1 text-xs font-medium transition-colors';
const PANEL_ACTIVE = 'border-filament/50 bg-filament-quiet text-ink-1';
const PANEL_IDLE =
  'border-line bg-surface-1 text-ink-3 hover:border-line-strong hover:text-ink-1';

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
    <aside className="flex min-w-0 flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setPanel('log')}
            className={`${PANEL_BUTTON} ${panel === 'log' ? PANEL_ACTIVE : PANEL_IDLE}`}
          >
            <Activity size={12} aria-hidden="true" />
            Action Log
            <span className="font-mono text-[11px] text-ink-3 tabular-nums">
              {state.actionLog.length}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setPanel('consistency')}
            className={`${PANEL_BUTTON} ${panel === 'consistency' ? PANEL_ACTIVE : PANEL_IDLE}`}
          >
            <ShieldCheck size={12} aria-hidden="true" />
            Consistency
            <span
              className={`font-mono text-[11px] tabular-nums ${
                report.failedCount === 0 ? 'text-pass' : 'text-fail'
              }`}
            >
              {report.passedCount}/{report.total}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setPanel('state')}
            className={`${PANEL_BUTTON} ${panel === 'state' ? PANEL_ACTIVE : PANEL_IDLE}`}
          >
            <Layers size={12} aria-hidden="true" />
            State JSON
          </button>
          <button
            type="button"
            onClick={() => setPanel('batch')}
            className={`${PANEL_BUTTON} ${panel === 'batch' ? PANEL_ACTIVE : PANEL_IDLE}`}
          >
            <Terminal size={12} aria-hidden="true" />
            Batch Script
          </button>
        </div>

        {onCollapse && (
          <button
            type="button"
            onClick={onCollapse}
            aria-label="Collapse inspector"
            title="Collapse inspector drawer"
            className="inline-flex items-center gap-1 rounded-[var(--radius-sm)] border border-line bg-surface-1 px-2 py-1 text-xs text-ink-3 transition-colors hover:border-line-strong hover:text-ink-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          >
            <PanelRightClose size={13} aria-hidden="true" />
            <span className="hidden sm:inline">Collapse</span>
          </button>
        )}
      </div>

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
    </aside>
  );
}
