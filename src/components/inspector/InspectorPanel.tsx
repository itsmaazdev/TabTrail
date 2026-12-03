import { useMemo, useState } from 'react';
import { Activity, Layers, ShieldCheck, Terminal } from 'lucide-react';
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

type InspectorTab = 'log' | 'consistency' | 'state' | 'batch';

interface InspectorPanelProps {
  state: BrowserEngineState;
  onDispatch: (action: EngineAction) => void;
  onRunScript: (script: string) => ScriptRunOutcome;
}

const PANEL_BUTTON =
  'inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-[10px] font-medium transition-colors';
const PANEL_ACTIVE = 'border-sky-400/30 bg-sky-400/15 text-sky-200';
const PANEL_IDLE =
  'border-white/10 bg-white/[0.02] text-slate-400 hover:border-white/20 hover:text-slate-200';

export default function InspectorPanel({
  state,
  onDispatch,
  onRunScript,
}: InspectorPanelProps) {
  const [panel, setPanel] = useState<InspectorTab>('log');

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
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-500">
            Inspector
          </span>
          <div className="flex flex-wrap gap-1">
            <button
              type="button"
              onClick={() => setPanel('log')}
              className={`${PANEL_BUTTON} ${panel === 'log' ? PANEL_ACTIVE : PANEL_IDLE}`}
            >
              <Activity size={12} />
              Action log
              <span className="text-slate-500">{state.actionLog.length}</span>
            </button>
            <button
              type="button"
              onClick={() => setPanel('consistency')}
              className={`${PANEL_BUTTON} ${panel === 'consistency' ? PANEL_ACTIVE : PANEL_IDLE}`}
            >
              <ShieldCheck size={12} />
              Consistency
              <span className={report.failedCount === 0 ? 'text-emerald-400' : 'text-rose-400'}>
                {report.failedCount === 0 ? 'pass' : `${report.failedCount} fail`}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setPanel('state')}
              className={`${PANEL_BUTTON} ${panel === 'state' ? PANEL_ACTIVE : PANEL_IDLE}`}
            >
              <Layers size={12} />
              State
            </button>
            <button
              type="button"
              onClick={() => setPanel('batch')}
              className={`${PANEL_BUTTON} ${panel === 'batch' ? PANEL_ACTIVE : PANEL_IDLE}`}
            >
              <Terminal size={12} />
              Batch script
            </button>
          </div>
        </div>
        <p className="text-[10px] text-slate-500">auto-checked after every action</p>
      </div>

      {panel === 'log' && <ActionLogPanel records={state.actionLog} />}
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
