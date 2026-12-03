import { useCallback, useEffect, useMemo, useState } from 'react';
import { MotionConfig, motion } from 'framer-motion';
import {
  ArrowLeft,
  Command,
  Eye,
  PanelRightOpen,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  X,
  Zap,
  ZapOff,
} from 'lucide-react';
import type { BrowserEngineState, CycleMode, EngineAction, ScriptRunOutcome } from './engine';
import {
  createInitialState,
  dispatchEngineAction,
  loadBrowserState,
  runCommandScript,
  runConsistencyChecks,
  saveBrowserState,
} from './engine';
import BrowserShell from './components/browser/BrowserShell';
import CommandPalette from './components/browser/CommandPalette';
import type { InspectorTab } from './components/inspector/InspectorPanel';
import InspectorPanel from './components/inspector/InspectorPanel';
import LandingPage from './components/landing/LandingPage';
import ThemeSwitcher from './components/ThemeSwitcher';
import type { PresetId } from './content/landing';
import { buildPresetState } from './content/landing';
import { useAppRoute } from './lib/useAppRoute';
import { useMotionPreference } from './lib/useMotionPreference';
import { useTheme } from './lib/useTheme';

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
  const { route, navigate } = useAppRoute();
  const { theme, setTheme } = useTheme();
  const { motionMode, toggleMotion } = useMotionPreference();
  const [state, setState] = useState<BrowserEngineState>(hydrate);
  const [snapshots, setSnapshots] = useState<Record<number, BrowserEngineState>>(() => ({
    [state.seqCounter]: state,
  }));
  const [previewSeq, setPreviewSeq] = useState<number | null>(null);
  const [inspectorOpen, setInspectorOpen] = useState(true);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [cycleMode, setCycleMode] = useState<CycleMode>('LINEAR');
  const [inspectorSeed, setInspectorSeed] = useState<{ key: number; tab: InspectorTab }>({
    key: 0,
    tab: 'log',
  });
  const [guidedNotice, setGuidedNotice] = useState<string | null>(null);

  useEffect(() => {
    saveBrowserState(state);
  }, [state]);

  // Global Cmd+K / Ctrl+K Spotlight Command Palette shortcut in /studio
  useEffect(() => {
    if (route !== 'studio') return;
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setPaletteOpen((open) => !open);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [route]);

  const dispatch = useCallback((action: EngineAction) => {
    setPreviewSeq(null);
    setState((current) => {
      const next = dispatchEngineAction(current, action).state;
      setSnapshots((prev) =>
        action.type === 'RESET'
          ? { [next.seqCounter]: next }
          : { ...prev, [next.seqCounter]: next },
      );
      return next;
    });
  }, []);

  const dismissError = useCallback(() => {
    setState((current) => (current.lastError === null ? current : { ...current, lastError: null }));
  }, []);

  const runScript = useCallback(
    (script: string): ScriptRunOutcome => {
      setPreviewSeq(null);
      const outcome = runCommandScript(state, script);
      setState(outcome.state);
      setSnapshots((prev) => ({
        ...prev,
        [outcome.state.seqCounter]: outcome.state,
      }));
      return outcome;
    },
    [state],
  );

  const handleLaunchEngine = useCallback(() => {
    setPreviewSeq(null);
    setGuidedNotice(null);
    navigate('studio');
  }, [navigate]);

  const handleLaunchPreset = useCallback(
    (presetId: PresetId) => {
      const preset = buildPresetState(presetId);
      setPreviewSeq(null);
      setState(preset.state);
      setSnapshots({ [preset.state.seqCounter]: preset.state });
      setInspectorOpen(true);
      setInspectorSeed((prev) => ({ key: prev.key + 1, tab: preset.inspectorTab }));
      setGuidedNotice(preset.label);
      if (presetId === 'mru-vs-linear') {
        setCycleMode('MRU');
      }
      navigate('studio');
    },
    [navigate],
  );

  const displayState = previewSeq !== null ? (snapshots[previewSeq] ?? state) : state;

  const report = useMemo(() => {
    const last = displayState.actionLog[displayState.actionLog.length - 1];
    return runConsistencyChecks(
      displayState,
      last && last.status === 'OK' ? last.actionType : undefined,
    );
  }, [displayState]);

  const violationDetail = report.failures
    .map((failure) => `${failure.id}: ${failure.message}`)
    .join('\n');

  const lastRecord = displayState.actionLog[displayState.actionLog.length - 1];
  const shimmerSeq =
    report.passed && lastRecord?.status === 'OK' ? lastRecord.seq : 0;

  if (route === 'landing') {
    return (
      <MotionConfig reducedMotion={motionMode === 'reduced' ? 'always' : 'user'}>
        <LandingPage
          theme={theme}
          onChangeTheme={setTheme}
          onLaunchEngine={handleLaunchEngine}
          onLaunchPreset={handleLaunchPreset}
        />
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion={motionMode === 'reduced' ? 'always' : 'user'}>
      <div className="relative min-h-screen overflow-x-hidden bg-canvas text-ink-1">
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0"
          style={{
            background:
              'radial-gradient(70% 50% at 50% -10%, color-mix(in srgb, var(--color-filament) 7%, transparent), transparent 70%)',
          }}
        />
        <main className="relative mx-auto flex w-full max-w-[1640px] flex-col gap-4 px-4 py-5 lg:px-6">
          <header className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setPreviewSeq(null);
                  navigate('landing');
                }}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-[var(--radius-sm)] border border-line bg-surface-1 px-2.5 py-1.5 text-xs font-medium text-ink-2 transition-colors hover:border-line-strong hover:text-ink-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                aria-label="Back to Overview"
              >
                <ArrowLeft size={13} aria-hidden="true" />
                Overview
              </button>
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-filament/25 bg-filament-quiet text-filament">
                <ShieldCheck size={18} aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h1 className="text-lg font-semibold tracking-tight text-ink-1">
                  Browser History &amp; Tab Cycle Engine
                </h1>
                <p className="text-xs text-ink-3">
                  Deterministic per-tab history, MRU cycling and automatic invariant checks
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <ThemeSwitcher theme={theme} onChangeTheme={setTheme} />
              <button
                type="button"
                onClick={toggleMotion}
                aria-pressed={motionMode === 'reduced'}
                title="Toggle animations between active springs and instant reduced motion"
                className="inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] border border-line bg-surface-1 px-2.5 py-1.5 text-xs font-medium text-ink-2 transition-colors hover:border-line-strong hover:text-ink-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              >
                {motionMode === 'on' ? (
                  <Zap size={12} className="text-cursor" aria-hidden="true" />
                ) : (
                  <ZapOff size={12} className="text-warn" aria-hidden="true" />
                )}
                <span>Motion: {motionMode === 'on' ? 'On' : 'Reduced'}</span>
              </button>
              <button
                type="button"
                onClick={() => setPaletteOpen(true)}
                title="Open Spotlight Command Palette (Cmd+K / Ctrl+K)"
                className="inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] border border-line bg-surface-1 px-2.5 py-1.5 text-xs font-medium text-ink-2 transition-colors hover:border-filament hover:text-ink-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              >
                <Command size={12} className="text-filament" aria-hidden="true" />
                <span className="hidden sm:inline">Commands</span>
                <kbd className="rounded border border-line bg-surface-2 px-1 font-mono text-[10px] text-ink-3">
                  ⌘K
                </kbd>
              </button>
              <span
                title={violationDetail || 'All six invariants pass'}
                className={`relative inline-flex items-center gap-1.5 overflow-hidden rounded-[var(--radius-sm)] border px-2.5 py-1.5 text-xs font-semibold tabular-nums ${
                  report.passed
                    ? 'border-pass/30 bg-pass/10 text-pass'
                    : 'border-fail/30 bg-fail/10 text-fail'
                }`}
              >
                {shimmerSeq > 0 && (
                  <motion.span
                    key={`shimmer-${shimmerSeq}`}
                    aria-hidden="true"
                    initial={{ x: '-120%', opacity: 0.75 }}
                    animate={{ x: '220%', opacity: 0 }}
                    transition={{ duration: 0.25, ease: 'easeOut' }}
                    className="pointer-events-none absolute inset-y-0 left-0 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-pass/55 to-transparent"
                  />
                )}
                {report.passed ? (
                  <ShieldCheck size={13} className="relative z-10" aria-hidden="true" />
                ) : (
                  <ShieldAlert size={13} className="relative z-10" aria-hidden="true" />
                )}
                <span className="relative z-10">
                  {report.passed
                    ? `${report.passedCount}/${report.total} Invariants OK`
                    : 'Consistency Violation'}
                </span>
              </span>
              {!inspectorOpen && (
                <button
                  type="button"
                  onClick={() => setInspectorOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] border border-filament/40 bg-filament-quiet px-2.5 py-1.5 text-xs font-medium text-ink-1 transition-colors hover:bg-filament/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                >
                  <PanelRightOpen size={13} aria-hidden="true" />
                  Show Inspector
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setGuidedNotice(null);
                  dispatch({ type: 'RESET' });
                }}
                className="inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] border border-line bg-surface-1 px-2.5 py-1.5 text-xs font-medium text-ink-2 transition-colors hover:border-line-strong hover:text-ink-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              >
                <RotateCcw size={12} aria-hidden="true" />
                Reset Session
              </button>
            </div>
          </header>

          {guidedNotice && (
            <div className="bhtce-fade flex items-center justify-between gap-3 rounded-[var(--radius-md)] border border-filament/30 bg-filament-quiet px-3.5 py-2 text-xs text-ink-1">
              <span className="min-w-0 truncate">{guidedNotice}</span>
              <button
                type="button"
                onClick={() => setGuidedNotice(null)}
                aria-label="Dismiss scenario banner"
                className="shrink-0 rounded p-0.5 text-ink-2 transition-colors hover:bg-surface-2 hover:text-ink-1"
              >
                <X size={13} aria-hidden="true" />
              </button>
            </div>
          )}

          {previewSeq !== null && (
            <div className="bhtce-fade flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-md)] border border-cursor/45 bg-cursor-quiet px-3.5 py-2 text-xs text-ink-1">
              <span className="inline-flex items-center gap-2 font-medium text-cursor">
                <Eye size={14} aria-hidden="true" />
                Time-Travel Preview: inspecting snapshot at seq {previewSeq} (read-only)
              </span>
              <button
                type="button"
                onClick={() => setPreviewSeq(null)}
                className="rounded-[var(--radius-sm)] border border-cursor/50 bg-surface-1 px-2.5 py-1 text-xs font-medium text-cursor transition-colors hover:bg-surface-2"
              >
                Return to Live
              </button>
            </div>
          )}

          <div
            className={`grid grid-cols-1 gap-4 ${
              inspectorOpen ? 'xl:grid-cols-[minmax(0,68fr)_minmax(0,32fr)]' : ''
            }`}
          >
            <BrowserShell
              state={displayState}
              onDispatch={dispatch}
              onDismissError={dismissError}
              cycleMode={cycleMode}
              onChangeCycleMode={setCycleMode}
              isPreview={previewSeq !== null}
              theme={theme}
            />
            {inspectorOpen && (
              <InspectorPanel
                key={inspectorSeed.key}
                defaultTab={inspectorSeed.tab}
                state={displayState}
                onDispatch={dispatch}
                onRunScript={runScript}
                snapshots={snapshots}
                previewSeq={previewSeq}
                onPreviewSeq={setPreviewSeq}
                onCollapse={() => setInspectorOpen(false)}
              />
            )}
          </div>
        </main>

        <CommandPalette
          open={paletteOpen}
          onClose={() => setPaletteOpen(false)}
          tabs={state.tabs}
          activeTabId={state.activeTabId}
          onSwitchTab={(tabId) => dispatch({ type: 'SWITCH_TAB', tabId })}
          onVisitUrl={(url) => dispatch({ type: 'VISIT', url })}
          onRunPreset={handleLaunchPreset}
          onInjectFault={(fault) => {
            setInspectorOpen(true);
            setInspectorSeed((prev) => ({ key: prev.key + 1, tab: 'consistency' }));
            dispatch({ type: 'INJECT_FAULT', fault });
          }}
          onRepair={() => dispatch({ type: 'REPAIR_STATE' })}
          onReset={() => {
            setGuidedNotice(null);
            dispatch({ type: 'RESET' });
          }}
        />
      </div>
    </MotionConfig>
  );
}
