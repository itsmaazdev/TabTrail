import { useState } from 'react';
import type { FormEvent } from 'react';
import { AnimatePresence, LayoutGroup, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Clock,
  ExternalLink,
  GitBranch,
  Globe,
  Monitor,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import type { HistoryNode, Tab } from '../../types/engine';
import { readHistoryChain, tabLabel } from '../../engine';
import { getSimulatedPage } from '../../data/mockPages';
import { formatClock } from '../inspector/meta';

export type NavDirection = 'BACK' | 'FORWARD' | 'VISIT' | 'SWITCH';

interface PageViewProps {
  tab: Tab | undefined;
  navDirection?: NavDirection;
  prunedNodes?: HistoryNode[];
  prunedSeq?: number;
  onDismissPruned?: () => void;
  onJumpSteps?: (delta: number) => void;
  onQuickVisit?: (url: string) => void;
}

type ViewportMode = 'simulated' | 'live';

const QUICK_BOOKMARKS = [
  'github.com',
  'docs.python.org',
  'leetcode.com',
  'wikipedia.org',
  'react.dev',
  'about:newtab',
];

const VIEWPORT_VARIANTS = {
  enter: (dir: NavDirection) => {
    if (dir === 'BACK') return { opacity: 0, x: -14, y: 0 };
    if (dir === 'FORWARD') return { opacity: 0, x: 14, y: 0 };
    if (dir === 'VISIT') return { opacity: 0, x: 0, y: 8 };
    return { opacity: 0, x: 0, y: 0 };
  },
  center: { opacity: 1, x: 0, y: 0 },
  exit: (dir: NavDirection) => {
    if (dir === 'BACK') return { opacity: 0, x: 10, y: 0 };
    if (dir === 'FORWARD') return { opacity: 0, x: -10, y: 0 };
    if (dir === 'VISIT') return { opacity: 0, x: 0, y: -6 };
    return { opacity: 0, x: 0, y: 0 };
  },
};

function shortHost(url: string): string {
  if (url === 'about:newtab') return 'about:newtab';
  return url.replace(/^https?:\/\//, '').replace(/\/$/, '');
}

/**
 * Animated dashed SVG connector between adjacent DLL nodes, flowing and
 * pointing toward the active CURRENT node.
 */
function DllConnector({ pointsRight }: { pointsRight: boolean }) {
  const strokeColor = pointsRight ? 'var(--accent-plum)' : 'var(--accent-amber)';
  return (
    <svg
      width="26"
      height="16"
      viewBox="0 0 26 16"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <line
        x1="2"
        y1="8"
        x2="24"
        y2="8"
        stroke={strokeColor}
        strokeWidth="1.5"
        strokeDasharray="4 4"
        className={pointsRight ? 'dll-march-fwd' : 'dll-march-rev'}
      />
      {pointsRight ? (
        <path
          d="M19 4L24 8L19 12"
          stroke={strokeColor}
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ) : (
        <path
          d="M7 4L2 8L7 12"
          stroke={strokeColor}
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
}

export default function PageView({
  tab,
  navDirection = 'VISIT',
  prunedNodes = [],
  prunedSeq = 0,
  onDismissPruned,
  onJumpSteps,
  onQuickVisit,
}: PageViewProps) {
  const [viewportMode, setViewportMode] = useState<ViewportMode>('simulated');
  const [googleQuery, setGoogleQuery] = useState('');

  if (!tab) {
    return (
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-10 text-center text-xs text-[var(--text-muted)]">
        No active tab.
      </div>
    );
  }

  const chain = readHistoryChain(tab.history);
  const page = tab.history.currentId ? (tab.history.nodes[tab.history.currentId] ?? null) : null;
  const currentIndex = page ? chain.findIndex((node) => node.id === page.id) : -1;
  const backCount = Math.max(currentIndex, 0);
  const forwardCount = currentIndex >= 0 ? chain.length - currentIndex - 1 : 0;
  const initial = (page?.title ?? 'N').slice(0, 1).toUpperCase();
  const activeUrl = page?.url ?? 'about:newtab';
  const isHttpUrl = /^https?:\/\//i.test(activeUrl);
  const simulated = getSimulatedPage(activeUrl, page?.title ?? 'New Tab');
  const pageTransitionKey = `${tab.id}:${page?.id ?? 'empty'}`;

  const handleGoogleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = googleQuery.trim();
    if (!trimmed || !onQuickVisit) return;
    onQuickVisit(`https://www.google.com/search?q=${encodeURIComponent(trimmed)}`);
    setGoogleQuery('');
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Quick-Visit Domain Pills directly under Address Bar */}
      {onQuickVisit && (
        <div className="flex flex-wrap items-center gap-1.5 px-1">
          <span className="mr-1 font-editorial-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-[var(--text-muted)]">
            Quick visit
          </span>
          {QUICK_BOOKMARKS.map((url) => (
            <button
              key={url}
              type="button"
              onClick={() => onQuickVisit(url)}
              className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1 font-editorial-mono text-[11px] text-[var(--text-secondary)] shadow-2xs transition-colors hover:border-[var(--accent-plum)]/40 hover:bg-[var(--bg-pill-lavender)] hover:text-[var(--text-plum)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            >
              {url}
            </button>
          ))}
        </div>
      )}

      {/* B) Active Page Viewport Card */}
      <section className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-[var(--studio-card-shadow)]">
        {/* Editorial Page Summary Header */}
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border-subtle)] px-5 py-4">
          <div className="flex min-w-0 items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--bg-pill-lavender)] font-editorial text-lg font-bold text-[var(--text-plum)]">
              {initial}
            </div>
            <div className="min-w-0">
              <p className="font-editorial-mono text-[11px] font-medium uppercase tracking-[0.1em] text-[var(--text-muted)]">
                {tabLabel(tab.id)} · Active Page
              </p>
              <h2 className="max-w-[680px] truncate font-editorial text-2xl font-bold leading-tight text-[var(--text-primary)]">
                {page?.title ?? 'New Tab'}
              </h2>
              <p className="mt-0.5 max-w-[680px] truncate font-editorial-mono text-xs text-[var(--text-muted)]">
                {activeUrl}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 font-editorial-mono text-[11px] text-[var(--text-secondary)] tabular-nums">
            <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-2.5 py-1">
              <ArrowLeft size={11} aria-hidden="true" /> {backCount} back
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-2.5 py-1">
              {forwardCount} forward <ArrowRight size={11} aria-hidden="true" />
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-[var(--bg-pill-lavender)] px-2.5 py-1 font-medium text-[var(--text-plum)]">
              {chain.length} {chain.length === 1 ? 'node' : 'nodes'}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-2.5 py-1">
              <Clock size={11} aria-hidden="true" /> {page ? formatClock(page.visitedAt) : '—'}
            </span>
          </div>
        </div>

        {/* Simulated / Live Frame Switcher Sub-bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/70 px-5 py-2.5">
          <div className="flex min-w-0 items-center gap-2">
            <Globe size={13} className="shrink-0 text-[var(--text-plum)]" aria-hidden="true" />
            <span className="truncate font-editorial-mono text-xs text-[var(--text-secondary)]">
              {simulated.domain}
            </span>
            <span className="shrink-0 rounded-full bg-[var(--bg-pill-lavender)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--text-plum)]">
              {simulated.category}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isHttpUrl && (
              <>
                <div className="flex items-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setViewportMode('simulated')}
                    className={`rounded-full px-3 py-0.5 font-medium transition-colors ${
                      viewportMode === 'simulated'
                        ? 'bg-[var(--accent-plum)] text-white'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    Simulated
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewportMode('live')}
                    className={`inline-flex items-center gap-1 rounded-full px-3 py-0.5 font-medium transition-colors ${
                      viewportMode === 'live'
                        ? 'bg-[var(--accent-plum)] text-white'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <Monitor size={11} aria-hidden="true" />
                    Live Frame
                  </button>
                </div>

                <a
                  href={activeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1 text-[11px] font-medium text-[var(--text-plum-deep)] transition-colors hover:border-[var(--accent-plum)]/40 hover:bg-[var(--bg-pill-lavender)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                >
                  Open site
                  <ExternalLink size={11} aria-hidden="true" />
                </a>
              </>
            )}
          </div>
        </div>

        <AnimatePresence mode="wait" initial={false} custom={navDirection}>
          <motion.div
            key={`${pageTransitionKey}:${viewportMode}`}
            custom={navDirection}
            variants={VIEWPORT_VARIANTS}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
          >
            {viewportMode === 'live' && isHttpUrl ? (
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-2 text-xs text-[var(--text-muted)]">
                  <span>
                    Embedded frame for <strong className="text-[var(--text-primary)]">{activeUrl}</strong> — sites with{' '}
                    <code className="font-editorial-mono text-[var(--text-plum)]">X-Frame-Options</code> / CSP block embedding; use{' '}
                    <strong className="text-[var(--text-primary)]">Open site ↗</strong> if blank.
                  </span>
                </div>
                <iframe
                  key={activeUrl}
                  src={activeUrl}
                  title={simulated.title}
                  sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
                  className="h-[280px] w-full border-0 bg-white"
                />
              </div>
            ) : (
              <div className="p-5">
                <h3 className="font-editorial text-base font-bold text-[var(--text-primary)]">
                  {simulated.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {simulated.summary}
                </p>

                {simulated.domain.startsWith('google.com') && onQuickVisit && (
                  <form onSubmit={handleGoogleSearch} className="mt-3.5 flex max-w-md items-center gap-2">
                    <div className="flex flex-1 items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-1.5 focus-within:border-[var(--accent-plum)]">
                      <Search size={13} className="text-[var(--text-muted)]" aria-hidden="true" />
                      <input
                        value={googleQuery}
                        onChange={(e) => setGoogleQuery(e.target.value)}
                        placeholder="Search Google inside simulator..."
                        aria-label="Simulated Google search"
                        className="min-w-0 flex-1 bg-transparent text-xs text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)]"
                      />
                    </div>
                    <button
                      type="submit"
                      className="rounded-full bg-[var(--accent-plum)] px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[var(--accent-plum-hover)]"
                    >
                      Search
                    </button>
                  </form>
                )}

                {onQuickVisit && simulated.links.length > 0 && (
                  <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                    {simulated.links.map((link) => (
                      <button
                        key={`${link.label}-${link.url}`}
                        type="button"
                        onClick={() => onQuickVisit(link.url)}
                        className="group flex flex-col rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3.5 py-2.5 text-left transition-all hover:border-[var(--accent-plum)]/45 hover:bg-[var(--bg-surface)] hover:shadow-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                      >
                        <span className="truncate text-xs font-semibold text-[var(--text-plum)]">
                          {link.label} →
                        </span>
                        <span className="mt-0.5 truncate text-[11px] text-[var(--text-muted)]">
                          {link.description}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </section>

      {/* Pruned Forward History Notice */}
      <AnimatePresence>
        {prunedNodes.length > 0 && (
          <motion.div
            key={`pruned-banner-${prunedSeq}`}
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16 }}
            className="flex items-center justify-between gap-2 rounded-2xl border border-[var(--studio-now-border)]/45 bg-[var(--studio-now-bg)] px-4 py-2.5 text-xs text-[var(--studio-now-text)]"
          >
            <span className="inline-flex min-w-0 items-center gap-2 font-medium">
              <Sparkles size={13} className="shrink-0" aria-hidden="true" />
              <span className="truncate">
                Forward history pruned: {prunedNodes.length} stale{' '}
                {prunedNodes.length === 1 ? 'node' : 'nodes'} removed on branch visit.
              </span>
            </span>
            {onDismissPruned && (
              <button
                type="button"
                onClick={onDismissPruned}
                aria-label="Dismiss pruned nodes notice"
                className="shrink-0 rounded-full p-1 opacity-80 transition-colors hover:bg-black/5 hover:opacity-100"
              >
                <X size={13} aria-hidden="true" />
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* C) Doubly-Linked List Canvas Card */}
      <section className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-[var(--studio-card-shadow)]">
        <div className="dll-canvas-bg p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 font-editorial-mono text-[11px] font-medium uppercase tracking-[0.08em] text-[var(--text-muted)]">
                <GitBranch size={12} className="text-[var(--text-plum)]" aria-hidden="true" />
                Doubly-Linked List Canvas · Click any node to jump cursor
              </span>
              <AnimatePresence>
                {prunedNodes.length > 0 && (
                  <motion.span
                    key={`pruned-pill-${prunedSeq}`}
                    initial={{ opacity: 0, scale: 0.72, y: 4 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    transition={{ type: 'spring', stiffness: 520, damping: 28 }}
                    className="inline-flex items-center rounded-full bg-[var(--studio-now-pill-bg)] px-2.5 py-0.5 font-editorial-mono text-[11px] font-semibold text-[var(--studio-now-text)] tabular-nums"
                  >
                    −{prunedNodes.length} pruned
                  </motion.span>
                )}
              </AnimatePresence>
            </div>
            <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1 font-editorial-mono text-[11px] text-[var(--text-secondary)]">
              {forwardCount > 0
                ? `${forwardCount} forward — next VISIT prunes tail`
                : 'Cursor at tail — Back moves cursor, Visit appends'}
            </span>
          </div>

          <LayoutGroup id={`dll-chain-${tab.id}`}>
            <div
              role="list"
              aria-label="Interactive doubly linked history list"
              className="bhtce-scroll flex items-center gap-1.5 overflow-x-auto py-1.5 pb-2.5"
            >
              {/* HEAD anchor */}
              <div
                title="head.prevId = null"
                className="shrink-0 cursor-default select-none rounded-full bg-[var(--bg-pill-lavender)] px-2.5 py-1 font-editorial-mono text-[11px] font-semibold text-[var(--text-plum)]"
              >
                HEAD
              </div>
              <div className="flex shrink-0 items-center text-[var(--text-plum)]/65" aria-hidden="true">
                <ArrowRight size={12} />
              </div>

              <AnimatePresence mode="popLayout" initial={false}>
                {chain.map((node, nodeIndex) => {
                  const isCurrent = page?.id === node.id;
                  const isForward = currentIndex >= 0 && nodeIndex > currentIndex;
                  const delta = currentIndex >= 0 ? nodeIndex - currentIndex : 0;

                  return (
                    <motion.div
                      key={node.id}
                      layout
                      role="listitem"
                      initial={{ opacity: 0, scale: 0.9, x: 16 }}
                      animate={{ opacity: 1, scale: 1, x: 0 }}
                      exit={{
                        opacity: 0,
                        scale: 0.85,
                        y: -12,
                        transition: { duration: 0.22, ease: [0.22, 1, 0.36, 1] },
                      }}
                      transition={{ type: 'spring', stiffness: 480, damping: 32 }}
                      className="flex shrink-0 items-center gap-1.5"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          if (delta !== 0 && onJumpSteps) onJumpSteps(delta);
                        }}
                        aria-current={isCurrent ? 'page' : undefined}
                        title={
                          isCurrent
                            ? `${node.title} (${node.url}) — current node`
                            : `Jump ${Math.abs(delta)} step(s) ${delta < 0 ? 'back' : 'forward'} to ${node.title}`
                        }
                        className={`group relative flex w-[152px] shrink-0 flex-col rounded-xl border p-2.5 text-left transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${
                          isCurrent
                            ? 'cursor-default border-transparent bg-[var(--studio-now-bg)]'
                            : isForward
                              ? 'cursor-pointer border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)]/80 opacity-75 hover:border-[var(--studio-now-border)] hover:opacity-100'
                              : 'cursor-pointer border-[var(--studio-node-border)] bg-[var(--bg-surface)] shadow-2xs hover:border-[var(--accent-plum)]/55 hover:shadow-sm'
                        }`}
                      >
                        {isCurrent && (
                          <motion.span
                            layoutId="current-pointer"
                            transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                            aria-hidden="true"
                            className="pointer-events-none absolute -inset-[1px] rounded-xl border-2 border-[var(--studio-now-border)] shadow-[0_0_24px_-6px_var(--studio-now-border)]"
                          />
                        )}

                        <div className="relative z-10 flex items-center justify-between gap-1">
                          <span className="truncate font-editorial-mono text-[10px] font-medium text-[var(--text-plum)] tabular-nums">
                            #{String(nodeIndex + 1).padStart(2, '0')} · {node.id}
                          </span>
                          {isCurrent && (
                            <span className="shrink-0 rounded-full bg-[var(--studio-now-pill-bg)] px-1.5 py-0.5 font-editorial-mono text-[9px] font-bold uppercase tracking-wide text-[var(--studio-now-text)]">
                              now
                            </span>
                          )}
                          {isForward && (
                            <span className="shrink-0 rounded-full bg-[var(--bg-pill-lavender)] px-1.5 py-0.5 font-editorial-mono text-[9px] font-semibold uppercase tracking-wide text-[var(--text-plum)]">
                              fwd
                            </span>
                          )}
                        </div>

                        <p className="relative z-10 mt-1.5 truncate text-[13px] font-semibold text-[var(--text-primary)]">
                          {node.title}
                        </p>
                        <p className="relative z-10 truncate font-editorial-mono text-[11px] text-[var(--text-muted)]">
                          {shortHost(node.url)}
                        </p>

                        <div className="relative z-10 mt-2 flex items-center justify-between gap-1 border-t border-[var(--border-subtle)] pt-1.5 font-editorial-mono text-[10px] text-[var(--text-muted)]">
                          <span className="truncate">←{node.prevId ?? 'null'}</span>
                          <span className="truncate">{node.nextId ?? 'null'}→</span>
                        </div>
                      </button>

                      {nodeIndex < chain.length - 1 && (
                        <DllConnector pointsRight={nodeIndex < currentIndex} />
                      )}
                    </motion.div>
                  );
                })}
              </AnimatePresence>

              <div className="flex shrink-0 items-center text-[var(--text-plum)]/65" aria-hidden="true">
                <ArrowRight size={12} />
              </div>
              <div
                title="tail.nextId = null"
                className="shrink-0 cursor-default select-none rounded-full bg-[var(--bg-pill-lavender)] px-2.5 py-1 font-editorial-mono text-[11px] font-semibold text-[var(--text-plum)]"
              >
                TAIL
              </div>

              {/* Ghosted / Faded Pruned Forward Nodes */}
              {prunedNodes.length > 0 && (
                <div className="ml-1 flex shrink-0 items-center gap-1.5 border-l border-dashed border-[var(--studio-now-border)]/50 pl-2">
                  {prunedNodes.map((ghost) => (
                    <motion.div
                      key={`pruned-${ghost.id}`}
                      initial={{ opacity: 0.9, scale: 0.94 }}
                      animate={{ opacity: 0.65, scale: 1 }}
                      transition={{ duration: 0.22 }}
                      title={`Pruned forward node: ${ghost.title} (${ghost.url})`}
                      className="flex w-[126px] shrink-0 cursor-default select-none flex-col rounded-xl border border-dashed border-[var(--studio-now-border)]/55 bg-[var(--studio-now-bg)] p-2.5"
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="truncate font-editorial-mono text-[10px] text-[var(--studio-now-text)]">
                          {ghost.id}
                        </span>
                        <span className="shrink-0 rounded-full bg-[var(--studio-now-pill-bg)] px-1.5 py-0.5 font-editorial-mono text-[9px] font-bold uppercase text-[var(--studio-now-text)]">
                          PRUNED
                        </span>
                      </div>
                      <p className="mt-1 truncate text-xs font-medium text-[var(--text-secondary)] line-through">
                        {ghost.title}
                      </p>
                      <p className="truncate font-editorial-mono text-[11px] text-[var(--text-muted)] line-through">
                        {shortHost(ghost.url)}
                      </p>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>
          </LayoutGroup>
        </div>

        {/* Bottom Pointer Telemetry Bar */}
        {page && (
          <div className="flex flex-wrap items-center gap-2 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-3 font-editorial-mono text-xs">
            <span className="rounded-full bg-[var(--studio-now-pill-bg)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--studio-now-text)]">
              currentId: <strong>{page.id}</strong>
            </span>
            <span className="rounded-full bg-[var(--bg-pill-lavender)] px-2.5 py-0.5 text-[11px] text-[var(--text-plum)]">
              prevId: <strong>{page.prevId ?? 'null'}</strong>
            </span>
            <span className="rounded-full bg-[var(--bg-pill-lavender)] px-2.5 py-0.5 text-[11px] text-[var(--text-plum)]">
              nextId: <strong>{page.nextId ?? 'null'}</strong>
            </span>
            <span className="rounded-full bg-[var(--bg-pill-lavender)] px-2.5 py-0.5 text-[11px] text-[var(--text-plum)]">
              headId: <strong>{tab.history.headId ?? 'null'}</strong>
            </span>
            <span className="rounded-full bg-[var(--bg-pill-lavender)] px-2.5 py-0.5 text-[11px] text-[var(--text-plum)]">
              tailId: <strong>{tab.history.tailId ?? 'null'}</strong>
            </span>
          </div>
        )}
      </section>
    </div>
  );
}
