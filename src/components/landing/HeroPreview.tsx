import { Fragment, useState } from 'react';
import { Check, RotateCcw, Sparkles } from 'lucide-react';
import type { BrowserEngineState } from '../../engine';
import {
  activeTabOf,
  createInitialState,
  dispatchEngineAction,
  readHistoryChain,
  runCommandScript,
  tabLabel,
} from '../../engine';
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

type SidebarView = 'overview' | 'mru' | 'log';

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

export default function HeroPreview({ theme = 'editorial' }: { theme?: ThemeId }) {
  const [session, setSession] = useState<PreviewSession>(createPreviewSession);
  const [guideStep, setGuideStep] = useState<'back' | 'visit' | 'done'>('back');
  const [sidebarView, setSidebarView] = useState<SidebarView>('overview');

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
  const allValid = report.passedCount === report.total;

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

  function handleSwitchTab(tabId: string) {
    setSession((prev) => {
      const result = dispatchEngineAction(prev.engine, { type: 'SWITCH_TAB', tabId });
      return {
        ...prev,
        engine: result.state,
        lastTruncated: 0,
      };
    });
    setSidebarView('overview');
  }

  function handleReset() {
    setSession(createPreviewSession());
    setGuideStep('back');
    setSidebarView('overview');
  }

  return (
    <div
      id="preview"
      data-theme-preview={theme}
      className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-[0_24px_60px_-20px_rgba(42,15,66,0.18)]"
    >
      {/* macOS-style window top bar */}
      <div className="flex items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-window-bar)] px-4 py-2.5">
        <div className="flex items-center gap-1.5" aria-hidden="true">
          <span className="h-2.5 w-2.5 rounded-full bg-[#D8D0E0]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#D8D0E0]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#D8D0E0]" />
        </div>
        <span className="font-editorial-mono text-[11px] text-[var(--text-muted)]">
          bhtce · pure reducer preview
        </span>
      </div>

      {/* Mobile compact plum tab strip */}
      <div className="flex flex-wrap items-center gap-1.5 bg-[var(--bg-sidebar)] px-3 py-2 text-white sm:hidden">
        <span className="mr-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-white font-editorial text-xs font-bold text-[#2A0F42]">
          T
        </span>
        {engine.tabs.map((tab) => {
          const isCurrentTab = sidebarView === 'overview' && tab.id === engine.activeTabId;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleSwitchTab(tab.id)}
              className={`shrink-0 whitespace-nowrap rounded-md px-2 py-1 text-[11px] font-medium transition-colors ${
                isCurrentTab
                  ? 'bg-[#4B1E75] text-white'
                  : 'text-[#C6B8D6] hover:text-white'
              }`}
            >
              {tabLabel(tab.id)}
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setSidebarView('mru')}
          className={`shrink-0 whitespace-nowrap rounded-md px-2 py-1 text-[11px] font-medium transition-colors ${
            sidebarView === 'mru' ? 'bg-[#4B1E75] text-white' : 'text-[#C6B8D6] hover:text-white'
          }`}
        >
          MRU Stack
        </button>
        <button
          type="button"
          onClick={() => setSidebarView('log')}
          className={`shrink-0 whitespace-nowrap rounded-md px-2 py-1 text-[11px] font-medium transition-colors ${
            sidebarView === 'log' ? 'bg-[#4B1E75] text-white' : 'text-[#C6B8D6] hover:text-white'
          }`}
        >
          Action Log
        </button>
      </div>

      {/* Split sidebar + live workspace */}
      <div className="flex min-h-[396px] flex-col sm:flex-row">
        {/* Left vertical dark plum sidebar (~116px) */}
        <aside
          aria-label="Preview navigation"
          className="hidden w-[116px] shrink-0 flex-col bg-[var(--bg-sidebar)] p-3.5 text-white sm:flex"
        >
          <div className="mb-6 flex h-8 w-8 items-center justify-center rounded-lg bg-white font-editorial text-lg font-bold text-[#2A0F42]">
            T
          </div>
          <ul className="space-y-1 text-xs">
            {engine.tabs.map((tab) => {
              const isCurrentTab = sidebarView === 'overview' && tab.id === engine.activeTabId;
              return (
                <li key={tab.id}>
                  <button
                    type="button"
                    onClick={() => handleSwitchTab(tab.id)}
                    className={`w-full rounded-lg px-2.5 py-2 text-left font-medium transition-colors ${
                      isCurrentTab
                        ? 'bg-[#4B1E75] text-white'
                        : 'text-[#C6B8D6] hover:text-white'
                    }`}
                  >
                    {tabLabel(tab.id)}
                  </button>
                </li>
              );
            })}
            <li className="pt-2">
              <button
                type="button"
                onClick={() => setSidebarView('mru')}
                className={`w-full rounded-lg px-2.5 py-2 text-left font-medium transition-colors ${
                  sidebarView === 'mru'
                    ? 'bg-[#4B1E75] text-white'
                    : 'text-[#C6B8D6] hover:text-white'
                }`}
              >
                MRU Stack
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => setSidebarView('log')}
                className={`w-full rounded-lg px-2.5 py-2 text-left font-medium transition-colors ${
                  sidebarView === 'log'
                    ? 'bg-[#4B1E75] text-white'
                    : 'text-[#C6B8D6] hover:text-white'
                }`}
              >
                Action Log
              </button>
            </li>
          </ul>
        </aside>

        {/* Right white workspace panel */}
        <div className="flex min-w-0 flex-1 flex-col justify-between p-5">
          <div>
            {/* Header row */}
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="font-editorial-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                  LIVE ENGINE PREVIEW · {activeTab ? tabLabel(activeTab.id) : 'Tab 1'} ·{' '}
                  <span className="tabular-nums">
                    {chain.length} {chain.length === 1 ? 'node' : 'nodes'}
                  </span>
                </p>
                <h2 className="mt-0.5 font-editorial text-xl font-bold text-[var(--text-primary)]">
                  Doubly-Linked Chain
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {lastTruncated > 0 && (
                  <span className="bhtce-fade inline-flex items-center rounded-full border border-[#E59224]/35 bg-[#E59224]/15 px-2.5 py-1 font-editorial-mono text-[11px] font-semibold text-[#B45309] tabular-nums">
                    −{lastTruncated} fwd pruned
                  </span>
                )}
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold tabular-nums ${
                    allValid
                      ? 'bg-[var(--bg-pill-mint)] text-[var(--text-mint)]'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  <Check size={11} strokeWidth={2.5} aria-hidden="true" />
                  {report.passedCount}/{report.total} invariants
                </span>
              </div>
            </div>

            {/* Connected Horizontal Node Stepper */}
            <div
              role="list"
              aria-label="Active tab doubly-linked history chain"
              className="bhtce-scroll mt-4 flex items-start justify-between gap-0.5 overflow-x-auto px-1 pb-2 pt-1.5 sm:gap-1"
            >
              {chain.map((node, index) => {
                const isCurrent = node.id === currentId;
                const isVisited = currentIndex >= 0 && index < currentIndex;
                const isForward = currentIndex >= 0 && index > currentIndex;

                return (
                  <Fragment key={node.id}>
                    <div
                      role="listitem"
                      aria-current={isCurrent ? 'page' : undefined}
                      className="flex min-w-[56px] flex-col items-center text-center sm:min-w-[68px]"
                    >
                      <span
                        className={`flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-bold transition-all ${
                          isCurrent
                            ? 'bg-[#E59224] text-white ring-4 ring-[#E59224]/20'
                            : isVisited
                              ? 'bg-[var(--accent-plum)] text-white'
                              : 'border-2 border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-muted)]'
                        }`}
                      >
                        {isCurrent ? '●' : isVisited ? '✓' : ''}
                      </span>
                      <span
                        className={`mt-1.5 max-w-[64px] truncate text-[10px] sm:max-w-[76px] sm:text-[11px] ${
                          isCurrent
                            ? 'font-semibold text-[var(--text-primary)]'
                            : 'text-[var(--text-secondary)]'
                        }`}
                        title={node.url}
                      >
                        {node.title}
                      </span>
                      <span className="font-editorial-mono text-[9px] text-[var(--text-muted)] sm:text-[10px]">
                        {isCurrent ? 'now' : isForward ? 'fwd' : shortHost(node.url)}
                      </span>
                    </div>
                    {index < chain.length - 1 && (
                      <div
                        aria-hidden="true"
                        className={`mt-3.5 h-[2px] min-w-[8px] flex-1 sm:min-w-[14px] ${
                          index >= currentIndex
                            ? 'border-t-2 border-dashed border-[#E59224]/60 bg-transparent'
                            : 'bg-[var(--accent-plum)]/45'
                        }`}
                      />
                    )}
                  </Fragment>
                );
              })}
            </div>

            {/* Inner Bordered White Card: MRU Stack / Log + Pointer Pills + Actions */}
            <div className="mt-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-4">
              {sidebarView === 'log' ? (
                <div>
                  <div className="mb-2.5 flex items-center justify-between text-xs">
                    <span className="font-semibold text-[var(--text-primary)]">
                      Action Log · Recent Transitions
                    </span>
                    <span className="font-editorial-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                      seq 1…{engine.actionLog.length}
                    </span>
                  </div>
                  <ul className="space-y-1.5 text-xs">
                    {engine.actionLog.slice(-3).map((record) => (
                      <li
                        key={record.seq}
                        className="flex items-center justify-between gap-2 text-[var(--text-secondary)]"
                      >
                        <span className="min-w-0 truncate">
                          <strong className="font-editorial-mono text-[var(--text-plum)]">
                            #{record.seq}
                          </strong>{' '}
                          {record.message}
                        </span>
                        <span className="shrink-0 rounded bg-[var(--bg-pill-lavender)] px-2 py-0.5 font-editorial-mono text-[10px] font-medium text-[var(--text-plum)]">
                          {record.actionType}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (
                <div>
                  <div className="mb-2.5 flex items-center justify-between text-xs">
                    <span className="font-semibold text-[var(--text-primary)]">
                      MRU Stack · Live Order
                    </span>
                    <span className="font-editorial-mono text-[11px] text-[var(--text-muted)]">
                      O(1) pointers
                    </span>
                  </div>

                  <ol aria-label="Most recently used tab stack" className="space-y-1.5 text-xs">
                    {engine.mruOrder.map((tabId, rank) => {
                      const tab = engine.tabs.find((item) => item.id === tabId);
                      const page =
                        tab && tab.history.currentId
                          ? tab.history.nodes[tab.history.currentId]
                          : null;
                      const isActive = tabId === engine.activeTabId;

                      return (
                        <li key={tabId} className="flex items-center justify-between gap-2">
                          <span className="flex items-center gap-1.5 text-[var(--text-secondary)]">
                            <strong className="font-editorial-mono text-[var(--text-plum)]">
                              #{rank + 1}
                            </strong>
                            <span
                              className={
                                isActive
                                  ? 'font-semibold text-[var(--text-primary)]'
                                  : undefined
                              }
                            >
                              {tabLabel(tabId)}
                            </span>
                            {isActive && (
                              <span className="rounded-full bg-[#E59224]/15 px-1.5 py-0.5 font-editorial-mono text-[10px] font-semibold text-[#B45309]">
                                active
                              </span>
                            )}
                          </span>
                          <span className="rounded bg-[var(--bg-pill-lavender)] px-2 py-0.5 font-editorial-mono text-[11px] text-[var(--text-plum)]">
                            {page ? shortHost(page.url) : 'empty'}
                          </span>
                        </li>
                      );
                    })}
                  </ol>

                  {/* Pointer token pills */}
                  <div className="mt-3 flex flex-wrap gap-1.5 border-t border-[var(--border-subtle)] pt-2.5">
                    <span className="rounded bg-[var(--bg-pill-lavender)] px-2 py-0.5 font-editorial-mono text-[11px] text-[var(--text-plum)]">
                      head.prevId = null
                    </span>
                    <span className="rounded bg-[var(--bg-pill-lavender)] px-2 py-0.5 font-editorial-mono text-[11px] text-[var(--text-plum)]">
                      currentId: {currentNode ? shortHost(currentNode.url) : 'null'}
                    </span>
                    <span className="rounded bg-[var(--bg-pill-lavender)] px-2 py-0.5 font-editorial-mono text-[11px] text-[var(--text-plum)]">
                      tail.nextId = null
                    </span>
                  </div>
                </div>
              )}

              {/* Interactive Action Strip + 2-Step Guided Cue */}
              <div className="mt-3.5 flex flex-wrap items-center gap-2 border-t border-[var(--border-subtle)] pt-3">
                <button
                  type="button"
                  onClick={handleVisit}
                  data-guide-active={shouldPulseVisit ? 'true' : undefined}
                  className={`rounded-full px-3 py-1 text-[11px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${
                    shouldPulseVisit
                      ? 'bhtce-cue-pulse bg-[#E59224] text-white'
                      : 'bg-[var(--accent-plum)] text-white hover:bg-[var(--accent-plum-hover)]'
                  }`}
                >
                  + Visit
                </button>
                <button
                  type="button"
                  onClick={handleBack}
                  disabled={!canGoBack}
                  data-guide-active={shouldPulseBack ? 'true' : undefined}
                  className={`rounded-full border px-3 py-1 text-[11px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${
                    shouldPulseBack
                      ? 'bhtce-cue-pulse border-[#E59224] bg-[#E59224]/15 text-[var(--text-primary)]'
                      : 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-pill-lavender)]'
                  }`}
                >
                  ← Back
                </button>
                <button
                  type="button"
                  onClick={handleCycleMru}
                  className="rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1 text-[11px] font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-pill-lavender)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                >
                  Cycle MRU
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  aria-label="Reset preview state"
                  title="Reset preview"
                  className="ml-auto inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-pill-lavender)] hover:text-[var(--text-plum)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                >
                  <RotateCcw size={11} aria-hidden="true" />
                  Reset
                </button>
              </div>

              {/* 2-step cue caption */}
              <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[11px] text-[var(--text-secondary)]">
                {guideStep === 'back' && (
                  <span className="rounded-full bg-[var(--bg-pill-lavender)] px-2 py-0.5 font-editorial-mono text-[10px] font-medium text-[var(--text-plum)]">
                    Step 1/2 · Click Back
                  </span>
                )}
                {guideStep === 'visit' && (
                  <span className="rounded-full bg-[#E59224]/15 px-2 py-0.5 font-editorial-mono text-[10px] font-semibold text-[#B45309]">
                    Step 2/2 · Click Visit to prune
                  </span>
                )}
                {guideStep === 'done' && (
                  <span className="rounded-full bg-[var(--bg-pill-mint)] px-2 py-0.5 font-editorial-mono text-[10px] font-semibold text-[var(--text-mint)]">
                    Forward branch pruned
                  </span>
                )}
                <span>
                  {guideStep === 'visit'
                    ? 'Forward node queued — click + Visit to watch it truncate.'
                    : 'Try Back then + Visit to witness amber forward-node truncation.'}
                </span>
              </div>
            </div>
          </div>

          {/* Bottom Status Strip inside window */}
          <div className="mt-3.5 flex flex-wrap items-center justify-between gap-x-2 gap-y-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-[11px] text-[var(--text-secondary)]">
            <span className="inline-flex min-w-0 items-center gap-1.5">
              <Sparkles
                size={12}
                className="shrink-0 text-[var(--text-plum)]"
                aria-hidden="true"
              />
              <span>
                Pure reducer · Monotonic action log · 0 orphan nodes
              </span>
            </span>
            <span className="shrink-0 font-editorial-mono text-[10px] text-[var(--text-muted)] tabular-nums">
              seq {lastRecord?.seq ?? 0}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
