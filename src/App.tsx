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
import FlameCursor from './components/FlameCursor';
import GlobalButtonGlow from './components/GlobalButtonGlow';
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

  const handleOpenChecksTab = useCallback(() => {
    setInspectorOpen(true);
    setInspectorSeed((prev) => ({ key: prev.key + 1, tab: 'consistency' }));
  }, []);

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
        <FlameCursor reducedMotion={motionMode === 'reduced'} />
        <GlobalButtonGlow reducedMotion={motionMode === 'reduced'} />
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
      <FlameCursor reducedMotion={motionMode === 'reduced'} />
      <GlobalButtonGlow reducedMotion={motionMode === 'reduced'} />
      <div className="studio-editorial-bg min-h-screen overflow-x-clip font-[Inter,sans-serif] text-[var(--text-primary)]">
        {/* 1. Unified Single-Row Sticky Top Bar */}
        <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-page)]/88 backdrop-blur-md">
          <div className="mx-auto flex max-w-[1680px] flex-wrap items-center justify-between gap-3 px-4 py-3 lg:px-6">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setPreviewSeq(null);
                  navigate('landing');
                }}
                className="font-editorial text-2xl font-bold text-[var(--text-plum-deep)] transition-opacity hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              >
                TabTrail
              </button>
              <span className="rounded-full bg-[var(--bg-pill-lavender)] px-2.5 py-0.5 font-editorial-mono text-[11px] font-semibold text-[var(--text-plum)]">
                Studio
              </span>
              <button
                type="button"
                onClick={() => {
                  setPreviewSeq(null);
                  navigate('landing');
                }}
                className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-pill-lavender)] hover:text-[var(--text-plum)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                aria-label="Back to Overview"
              >
                <ArrowLeft size={13} aria-hidden="true" />
                <span>Overview</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              {/* Clickable Invariants Status Pill */}
              <button
                type="button"
                onClick={handleOpenChecksTab}
                title={violationDetail || 'All six invariants pass — click to inspect Checks'}
                className={`relative inline-flex items-center gap-1.5 overflow-hidden rounded-full border px-2.5 py-1 text-[11px] font-semibold tabular-nums transition-opacity hover:opacity-90 sm:px-3 sm:py-1.5 sm:text-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${
                  report.passed
                    ? 'border-[var(--studio-mint-border)] bg-[var(--studio-mint-bg)] text-[var(--studio-mint-text)]'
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
                    className="pointer-events-none absolute inset-y-0 left-0 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-[var(--studio-mint-text)]/35 to-transparent"
                  />
                )}
                {report.passed ? (
                  <ShieldCheck size={13} className="relative z-10" aria-hidden="true" />
                ) : (
                  <ShieldAlert size={13} className="relative z-10" aria-hidden="true" />
                )}
                <span className="relative z-10 whitespace-nowrap">
                  {report.passed
                    ? `${report.passedCount}/${report.total} Invariants OK`
                    : 'Consistency Violation'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setPaletteOpen(true)}
                title="Open Spotlight Command Palette (Cmd+K / Ctrl+K)"
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--accent-plum)]/40 hover:bg-[var(--bg-pill-lavender)] sm:px-3 sm:py-1.5 sm:text-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              >
                <Command size={12} className="text-[var(--text-plum)]" aria-hidden="true" />
                <span className="hidden sm:inline">Commands</span>
                <kbd className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-1.5 font-editorial-mono text-[10px] text-[var(--text-muted)]">
                  ⌘K
                </kbd>
              </button>

              <button
                type="button"
                onClick={toggleMotion}
                aria-pressed={motionMode === 'reduced'}
                title="Toggle animations between active springs and instant reduced motion"
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--accent-plum)]/40 hover:text-[var(--text-primary)] sm:px-3 sm:py-1.5 sm:text-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              >
                {motionMode === 'on' ? (
                  <Zap size={12} className="text-[var(--studio-now-text)]" aria-hidden="true" />
                ) : (
                  <ZapOff size={12} className="text-[var(--studio-now-text)]" aria-hidden="true" />
                )}
                <span className="hidden md:inline">
                  Motion: {motionMode === 'on' ? 'On' : 'Reduced'}
                </span>
              </button>

              <ThemeSwitcher theme={theme} onChangeTheme={setTheme} />

              {!inspectorOpen && (
                <button
                  type="button"
                  onClick={() => setInspectorOpen(true)}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-[var(--accent-plum)] px-3 py-1 text-[11px] font-medium text-white transition-colors hover:bg-[var(--accent-plum-hover)] sm:px-3.5 sm:py-1.5 sm:text-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                >
                  <PanelRightOpen size={13} aria-hidden="true" />
                  <span>Show Inspector</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setGuidedNotice(null);
                  dispatch({ type: 'RESET' });
                }}
                aria-label="Reset Session"
                title="Reset Session"
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-1 text-[11px] font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-pill-lavender)] hover:text-[var(--text-plum)] sm:px-3 sm:py-1.5 sm:text-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              >
                <RotateCcw size={12} aria-hidden="true" />
                <span className="hidden sm:inline">Reset</span>
              </button>
            </div>
          </div>
        </header>

        <main className="mx-auto flex w-full max-w-[1680px] flex-col gap-4 px-4 py-5 lg:px-6">
          {guidedNotice && (
            <div className="bhtce-fade flex items-center justify-between gap-3 rounded-2xl border border-[var(--accent-plum)]/25 bg-[var(--bg-pill-lavender)] px-4 py-2.5 text-xs font-medium text-[var(--text-plum-deep)]">
              <span className="min-w-0 truncate">{guidedNotice}</span>
              <button
                type="button"
                onClick={() => setGuidedNotice(null)}
                aria-label="Dismiss scenario banner"
                className="shrink-0 rounded-full p-1 text-[var(--text-plum)] transition-colors hover:bg-black/5"
              >
                <X size={13} aria-hidden="true" />
              </button>
            </div>
          )}

          {previewSeq !== null && (
            <div className="bhtce-fade flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--studio-now-border)]/45 bg-[var(--studio-now-bg)] px-4 py-2.5 text-xs">
              <span className="inline-flex items-center gap-2 font-medium text-[var(--studio-now-text)]">
                <Eye size={14} aria-hidden="true" />
                Time-Travel Preview: inspecting snapshot at seq {previewSeq} (read-only)
              </span>
              <button
                type="button"
                onClick={() => setPreviewSeq(null)}
                className="rounded-full border border-[var(--studio-now-border)]/50 bg-[var(--bg-surface)] px-3 py-1 text-xs font-medium text-[var(--studio-now-text)] transition-colors hover:bg-[var(--studio-now-pill-bg)]"
              >
                Return to Live
              </button>
            </div>
          )}

          {/* 3-Zone Editorial Workspace: Plum Rail + Main Stage (inside BrowserShell) + Docked Inspector */}
          <div
            className={`grid grid-cols-1 gap-5 xl:items-start ${
              inspectorOpen ? 'xl:grid-cols-[minmax(0,1fr)_384px]' : ''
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
