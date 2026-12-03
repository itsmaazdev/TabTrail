import { useCallback, useEffect, useMemo, useState } from 'react';
import { RotateCcw, ShieldAlert, ShieldCheck } from 'lucide-react';
import type { BrowserEngineState, EngineAction, ScriptRunOutcome } from './engine';
import {
  createInitialState,
  dispatchEngineAction,
  loadBrowserState,
  runCommandScript,
  runConsistencyChecks,
  saveBrowserState,
} from './engine';
import BrowserShell from './components/browser/BrowserShell';
import InspectorPanel from './components/inspector/InspectorPanel';

/**
 * Restores the previous session from localStorage. Missing state, malformed
 * JSON, a bad structure or a snapshot that fails the consistency checks all
 * fall back cleanly to a fresh initial state.
 */
function hydrate(): BrowserEngineState {
  try {
    const stored = loadBrowserState();
    if (!stored) return createInitialState();

    const last = stored.actionLog[stored.actionLog.length - 1];
    const report = runConsistencyChecks(
      stored,
      last && last.status === 'OK' ? last.actionType : undefined,
    );
    return report.passed ? stored : createInitialState();
  } catch {
    return createInitialState();
  }
}

export default function App() {
  const [state, setState] = useState<BrowserEngineState>(hydrate);

  useEffect(() => {
    saveBrowserState(state);
  }, [state]);

  const dispatch = useCallback((action: EngineAction) => {
    setState((current) => dispatchEngineAction(current, action).state);
  }, []);

  const dismissError = useCallback(() => {
    setState((current) => (current.lastError === null ? current : { ...current, lastError: null }));
  }, []);

  const runScript = useCallback(
    (script: string): ScriptRunOutcome => {
      const outcome = runCommandScript(state, script);
      setState(outcome.state);
      return outcome;
    },
    [state],
  );

  const report = useMemo(() => {
    const last = state.actionLog[state.actionLog.length - 1];
    return runConsistencyChecks(
      state,
      last && last.status === 'OK' ? last.actionType : undefined,
    );
  }, [state]);

  const violationDetail = report.failures
    .map((failure) => `${failure.id}: ${failure.message}`)
    .join('\n');

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#06080c] text-slate-200">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(70%_50%_at_50%_-10%,rgba(56,189,248,0.12),transparent_70%)]" />
      <main className="relative mx-auto flex w-full max-w-[1600px] flex-col gap-4 px-4 py-5 lg:px-6">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-sky-400/25 bg-sky-400/10 text-sky-300">
              <ShieldCheck size={18} />
            </div>
            <div className="min-w-0">
              <h1 className="text-lg font-semibold tracking-tight text-slate-50">
                Browser History &amp; Tab Cycle Engine
              </h1>
              <p className="text-[11px] text-slate-400">
                Deterministic per-tab history, MRU cycling and automatic invariant checks
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span
              title={violationDetail || 'All six invariants pass'}
              className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-[11px] font-semibold ${
                report.passed
                  ? 'border-emerald-400/25 bg-emerald-400/10 text-emerald-300'
                  : 'border-rose-400/25 bg-rose-400/10 text-rose-300'
              }`}
            >
              {report.passed ? <ShieldCheck size={13} /> : <ShieldAlert size={13} />}
              {report.passed
                ? `${report.passedCount}/${report.total} Invariants OK`
                : 'Consistency Violation'}
            </span>
            <button
              type="button"
              onClick={() => dispatch({ type: 'RESET' })}
              className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-white/[0.03] px-2.5 py-1.5 text-[10px] font-medium text-slate-300 transition-colors hover:border-white/20 hover:text-white"
            >
              <RotateCcw size={12} />
              Reset Session
            </button>
          </div>
        </header>

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,58fr)_minmax(0,42fr)]">
          <BrowserShell
            state={state}
            onDispatch={dispatch}
            onDismissError={dismissError}
          />
          <InspectorPanel
            state={state}
            onDispatch={dispatch}
            onRunScript={runScript}
          />
        </div>
      </main>
    </div>
  );
}
