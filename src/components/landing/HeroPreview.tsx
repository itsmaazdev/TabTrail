import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  GitBranch,
  Plus,
  RotateCcw,
  Shuffle,
} from 'lucide-react';
import type { BrowserEngineState } from '../../engine';
import {
  activeTabOf,
  createInitialState,
  dispatchEngineAction,
  readHistoryChain,
  runCommandScript,
  tabLabel,
} from '../../engine';
import { handlePointerGlow } from '../../lib/usePointerGlow';
import type { ThemeId } from '../../lib/useTheme';

const PREVIEW_URLS = [
  'wikipedia.org',
  'leetcode.com',
  'arxiv.org',
  'react.dev',
  'docs.python.org',
  'github.com',
];

interface PreviewSession {
  engine: BrowserEngineState;
  urlCursor: number;
  lastTruncated: number;
}

function createPreviewSession(): PreviewSession {
  const initial = createInitialState();
  const seeded = runCommandScript(
    initial,
    [
      'VISIT google.com',
      'VISIT youtube.com',
      'VISIT github.com',
      'NEW_TAB docs.python.org',
      'VISIT react.dev',
      'NEW_TAB wikipedia.org',
      'SWITCH 1',
    ].join('\n'),
  );
  return {
    engine: seeded.state,
    urlCursor: 0,
    lastTruncated: 0,
  };
}

function shortHost(url: string): string {
  if (url === 'about:newtab') return 'about:newtab';
  return url.replace(/^https?:\/\//, '').replace(/\/$/, '');
}

export default function HeroPreview({ theme = 'precision' }: { theme?: ThemeId }) {
  const [session, setSession] = useState<PreviewSession>(createPreviewSession);
  const [guideStep, setGuideStep] = useState<'back' | 'visit' | 'done'>('back');

  const { engine, lastTruncated } = session;
  const activeTab = activeTabOf(engine);
  const chain = activeTab ? readHistoryChain(activeTab.history) : [];
  const currentId = activeTab?.history.currentId ?? null;
  const currentIndex = chain.findIndex((node) => node.id === currentId);
  const currentNode = currentIndex >= 0 ? chain[currentIndex] : null;
  const canGoBack = Boolean(currentNode?.prevId);
  const lastRecord = engine.actionLog[engine.actionLog.length - 1];
  const report = engine.lastReport;
  const shouldPulseBack = guideStep === 'back' && canGoBack;
  const shouldPulseVisit = guideStep === 'visit';

  function handleVisit() {
    setSession((prev) => {
      const nextUrl = PREVIEW_URLS[prev.urlCursor % PREVIEW_URLS.length];
      const result = dispatchEngineAction(prev.engine, { type: 'VISIT', url: nextUrl });
      return {
        engine: result.state,
        urlCursor: prev.urlCursor + 1,
        lastTruncated: result.truncatedCount,
      };
    });
    if (guideStep === 'visit') {
      setGuideStep('done');
    }
  }

  function handleBack() {
    setSession((prev) => {
      const result = dispatchEngineAction(prev.engine, { type: 'BACK' });
      return {
        ...prev,
        engine: result.state,
        lastTruncated: 0,
      };
    });
    if (guideStep === 'back') {
      setGuideStep('visit');
    }
  }

  function handleCycleMru() {
    setSession((prev) => {
      const result = dispatchEngineAction(prev.engine, {
        type: 'CYCLE_TAB',
        direction: 'NEXT',
        mode: 'MRU',
      });
      return {
        ...prev,
        engine: result.state,
        lastTruncated: 0,
      };
    });
  }

  function handleReset() {
    setSession(createPreviewSession());
    setGuideStep('back');
  }

  return (
    <div
      id="preview"
      onMouseMove={handlePointerGlow}
      className="theme-panel bento-glow overflow-hidden rounded-[var(--radius-lg)] border border-line bg-surface-1"
    >
      {theme === 'bento' && (
        <div className="flex items-center justify-between border-b border-line bg-well px-4 py-2.5">
          <div className="flex items-center gap-2" aria-hidden="true">
            <span className="h-3 w-3 rounded-full bg-[#FF5F57]" />
            <span className="h-3 w-3 rounded-full bg-[#FEBC2E]" />
            <span className="h-3 w-3 rounded-full bg-[#28C840]" />
          </div>
          <span className="font-mono text-xs text-ink-3">TabTrail — Interactive Preview</span>
          <span className="w-12" aria-hidden="true" />
        </div>
      )}
      {/* Preview control bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3 sm:px-5">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.08em] text-ink-3">
            <GitBranch size={13} className="text-filament" />
            Live Engine Preview
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface-2 px-2.5 py-0.5 text-xs font-medium text-pass tabular-nums">
            <Check size={12} aria-hidden="true" />
            {report.passedCount}/{report.total} invariants
          </span>
          {lastTruncated > 0 && (
            <span className="bhtce-fade inline-flex items-center rounded-full border border-ghost/40 bg-ghost-quiet px-2.5 py-0.5 text-xs font-medium text-ghost tabular-nums">
              −{lastTruncated} fwd pruned
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleVisit}
            data-guide-active={shouldPulseVisit ? 'true' : undefined}
            className={`inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] border px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${
              shouldPulseVisit
                ? 'bhtce-cue-pulse border-cursor bg-cursor-quiet text-ink-1'
                : 'border-filament/40 bg-filament-quiet text-ink-1 hover:border-filament hover:bg-filament/20'
            }`}
          >
            <Plus size={13} aria-hidden="true" />
            Visit
          </button>
          <button
            type="button"
            onClick={handleBack}
            disabled={!canGoBack}
            data-guide-active={shouldPulseBack ? 'true' : undefined}
            className={`inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] border px-3 py-1.5 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${
              shouldPulseBack
                ? 'bhtce-cue-pulse border-cursor bg-cursor-quiet text-ink-1'
                : 'border-line-strong bg-surface-2 text-ink-1 hover:border-ink-3/50 hover:bg-surface-3'
            }`}
          >
            <ArrowLeft size={13} aria-hidden="true" />
            Back
          </button>
          <button
            type="button"
            onClick={handleCycleMru}
            className="inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] border border-cursor/35 bg-cursor-quiet px-3 py-1.5 text-xs font-medium text-cursor transition-colors hover:border-cursor/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          >
            <Shuffle size={13} aria-hidden="true" />
            Cycle MRU
          </button>
          <button
            type="button"
            onClick={handleReset}
            aria-label="Reset preview state"
            title="Reset preview"
            className="inline-flex items-center justify-center rounded-[var(--radius-sm)] border border-line bg-surface-2 p-1.5 text-ink-3 transition-colors hover:border-line-strong hover:text-ink-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          >
            <RotateCcw size={13} aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Dual diagram: DLL Chain + Live MRU Stack */}
      <div className="grid grid-cols-1 divide-y divide-line lg:grid-cols-[minmax(0,1fr)_272px] lg:divide-x lg:divide-y-0">
        {/* Doubly-Linked History Chain */}
        <div className="min-w-0 bg-well p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-medium uppercase tracking-[0.08em] text-ink-3">
                Doubly-Linked Chain
              </span>
              <span className="rounded border border-line bg-surface-2 px-2 py-0.5 font-mono text-xs text-ink-2">
                {activeTab ? tabLabel(activeTab.id) : '—'}
              </span>
            </div>
            <span className="font-mono text-xs text-ink-3 tabular-nums">
              {chain.length} {chain.length === 1 ? 'node' : 'nodes'}
            </span>
          </div>

          <div
            role="list"
            aria-label="Active tab doubly-linked history chain"
            className="bhtce-scroll flex items-center gap-2 overflow-x-auto pb-2"
          >
            <span className="shrink-0 font-mono text-xs text-ink-3">head</span>
            <ArrowRight size={12} className="shrink-0 text-filament/70" aria-hidden="true" />

            {chain.map((node, index) => {
              const isCurrent = node.id === currentId;
              const isForward = currentIndex >= 0 && index > currentIndex;

              return (
                <div key={node.id} role="listitem" className="flex shrink-0 items-center gap-2">
                  <div
                    aria-current={isCurrent ? 'page' : undefined}
                    className={`bhtce-causal-in flex min-w-[132px] flex-col rounded-[var(--radius-md)] border px-3 py-2 transition-colors ${
                      isCurrent
                        ? 'border-cursor bg-cursor-quiet'
                        : isForward
                          ? 'border-dashed border-ghost/60 bg-ghost-quiet opacity-75'
                          : 'border-line bg-surface-2'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs text-ink-3 tabular-nums">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      {isCurrent && (
                        <span className="rounded bg-cursor/20 px-1.5 py-0.5 font-mono text-[11px] font-medium text-cursor">
                          now
                        </span>
                      )}
                      {isForward && (
                        <span className="rounded bg-ghost/15 px-1.5 py-0.5 font-mono text-[11px] font-medium text-ghost">
                          fwd
                        </span>
                      )}
                    </div>
                    <p className="mt-1 truncate text-[13px] font-medium text-ink-1">
                      {node.title}
                    </p>
                    <p className="truncate font-mono text-xs text-ink-3">
                      {shortHost(node.url)}
                    </p>
                  </div>

                  {index < chain.length - 1 && (
                    <span
                      aria-hidden="true"
                      className={`shrink-0 font-mono text-xs ${
                        index >= currentIndex ? 'text-ghost/75' : 'text-filament'
                      }`}
                    >
                      ⇄
                    </span>
                  )}
                </div>
              );
            })}

            <ArrowRight size={12} className="shrink-0 text-filament/70" aria-hidden="true" />
            <span className="shrink-0 font-mono text-xs text-ink-3">tail</span>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-ink-3">
            {guideStep === 'back' && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-cursor/40 bg-cursor-quiet px-2.5 py-0.5 font-mono text-[11px] font-medium text-cursor">
                Step 1/2 · Click Back
              </span>
            )}
            {guideStep === 'visit' && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-ghost/45 bg-ghost-quiet px-2.5 py-0.5 font-mono text-[11px] font-medium text-ghost">
                Step 2/2 · Click Visit to prune
              </span>
            )}
            {guideStep === 'done' && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-pass/40 bg-pass/10 px-2.5 py-0.5 font-mono text-[11px] font-medium text-pass">
                Forward branch pruned
              </span>
            )}
            <p>
              <span className="text-cursor">Teal</span> marks the active cursor.{' '}
              {guideStep === 'visit' ? (
                <>
                  Forward history is now marked in <span className="text-ghost">amber</span> — click{' '}
                  <span className="font-medium text-ink-2">Visit</span> to watch it get pruned.
                </>
              ) : (
                <>
                  Click <span className="font-medium text-ink-2">Back</span> to move into forward history, then{' '}
                  <span className="font-medium text-ink-2">Visit</span> to watch{' '}
                  <span className="text-ghost">amber</span> forward nodes get pruned.
                </>
              )}
            </p>
          </div>
        </div>

        {/* Live MRU Stack */}
        <div className="bg-surface-1 p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-[11px] font-medium uppercase tracking-[0.08em] text-ink-3">
              MRU Stack
            </span>
            <span className="font-mono text-xs text-ink-3 tabular-nums">
              {engine.mruOrder.length} tabs
            </span>
          </div>

          <ol aria-label="Most recently used tab stack" className="space-y-2">
            {engine.mruOrder.map((tabId, rank) => {
              const tab = engine.tabs.find((item) => item.id === tabId);
              const page =
                tab && tab.history.currentId
                  ? tab.history.nodes[tab.history.currentId]
                  : null;
              const isActive = tabId === engine.activeTabId;

              return (
                <li
                  key={tabId}
                  className={`flex items-center justify-between gap-2 rounded-[var(--radius-md)] border px-3 py-2 transition-colors ${
                    isActive
                      ? 'border-cursor/60 bg-cursor-quiet'
                      : 'border-line bg-surface-2'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="font-mono text-xs text-ink-3 tabular-nums">
                      #{rank + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-medium text-ink-1">
                        {tabLabel(tabId)}
                      </p>
                      <p className="truncate font-mono text-xs text-ink-3">
                        {page ? shortHost(page.url) : 'empty'}
                      </p>
                    </div>
                  </div>
                  {isActive && (
                    <span className="shrink-0 rounded-full border border-cursor/40 bg-surface-1 px-2 py-0.5 font-mono text-[11px] text-cursor">
                      now
                    </span>
                  )}
                </li>
              );
            })}
          </ol>
        </div>
      </div>

      {/* Engine trace readout */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-surface-2/60 px-4 py-2.5 text-xs sm:px-5">
        <div className="flex min-w-0 items-center gap-2">
          <span className="shrink-0 font-mono text-ink-3 tabular-nums">
            seq {lastRecord?.seq ?? 0}
          </span>
          <span
            className={`shrink-0 rounded px-1.5 py-0.5 font-mono text-[11px] font-medium ${
              lastRecord?.status === 'BLOCKED'
                ? 'bg-warn/15 text-warn'
                : lastRecord?.status === 'ERROR'
                  ? 'bg-fail/15 text-fail'
                  : 'bg-pass/15 text-pass'
            }`}
          >
            {lastRecord?.status ?? 'READY'}
          </span>
          <span className="truncate text-ink-2">
            {lastRecord?.message ?? 'Ready'}
          </span>
        </div>
        <span className="font-mono text-xs text-ink-3 tabular-nums">
          head.prevId = null · tail.nextId = null
        </span>
      </div>
    </div>
  );
}
