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
  const strokeColor = pointsRight ? 'var(--color-filament)' : 'var(--color-ghost)';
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
      <div className="bg-well px-4 py-10 text-center text-xs text-ink-3">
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
    <div className="relative bg-surface-1 p-5">
      <div className="relative flex flex-col gap-4">
        {/* Active Page Summary Header */}
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--radius-md)] border border-filament/30 bg-filament-quiet text-base font-semibold text-filament">
              {initial}
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-medium uppercase tracking-[0.1em] text-ink-3">
                {tabLabel(tab.id)} · Active Page
              </p>
              <h2 className="max-w-[680px] truncate text-base font-semibold text-ink-1">
                {page?.title ?? 'New Tab'}
              </h2>
              <p className="max-w-[680px] truncate font-mono text-xs text-ink-3">
                {activeUrl}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-xs text-ink-2 tabular-nums">
            <span className="inline-flex items-center gap-1 rounded-[var(--radius-sm)] border border-line bg-surface-2 px-2 py-1">
              <ArrowLeft size={11} aria-hidden="true" /> {backCount} back
            </span>
            <span className="inline-flex items-center gap-1 rounded-[var(--radius-sm)] border border-line bg-surface-2 px-2 py-1">
              {forwardCount} forward <ArrowRight size={11} aria-hidden="true" />
            </span>
            <span className="inline-flex items-center gap-1 rounded-[var(--radius-sm)] border border-line bg-surface-2 px-2 py-1">
              {chain.length} {chain.length === 1 ? 'node' : 'nodes'}
            </span>
            <span className="inline-flex items-center gap-1 rounded-[var(--radius-sm)] border border-line bg-surface-2 px-2 py-1 font-mono">
              <Clock size={11} aria-hidden="true" /> {page ? formatClock(page.visitedAt) : '—'}
            </span>
          </div>
        </div>

        {/* Quick-Bookmark Pills for Rapid Navigation */}
        {onQuickVisit && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-[11px] font-medium uppercase tracking-[0.08em] text-ink-3">
              Quick visit
            </span>
            {QUICK_BOOKMARKS.map((url) => (
              <button
                key={url}
                type="button"
                onClick={() => onQuickVisit(url)}
                className="rounded-full border border-line bg-surface-2 px-2.5 py-1 font-mono text-xs text-ink-2 transition-colors hover:border-filament/50 hover:bg-filament-quiet hover:text-ink-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              >
                {url}
              </button>
            ))}
          </div>
        )}

        {/* Interactive Page Viewport with Directional Spatial Transitions */}
        <div className="overflow-hidden rounded-[var(--radius-lg)] border border-line bg-well">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-surface-2/70 px-3.5 py-2">
            <div className="flex min-w-0 items-center gap-2">
              <Globe size={13} className="shrink-0 text-cursor" aria-hidden="true" />
              <span className="truncate font-mono text-xs text-ink-2">
                {simulated.domain}
              </span>
              <span className="shrink-0 rounded-full border border-line-strong bg-surface-1 px-2 py-0.5 text-[11px] text-ink-3">
                {simulated.category}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {isHttpUrl && (
                <>
                  <div className="flex items-center rounded-[var(--radius-sm)] border border-line bg-surface-1 p-0.5 text-[11px]">
                    <button
                      type="button"
                      onClick={() => setViewportMode('simulated')}
                      className={`rounded px-2 py-0.5 font-medium transition-colors ${
                        viewportMode === 'simulated'
                          ? 'bg-filament-quiet text-filament'
                          : 'text-ink-3 hover:text-ink-1'
                      }`}
                    >
                      Simulated
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewportMode('live')}
                      className={`inline-flex items-center gap-1 rounded px-2 py-0.5 font-medium transition-colors ${
                        viewportMode === 'live'
                          ? 'bg-cursor-quiet text-cursor'
                          : 'text-ink-3 hover:text-ink-1'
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
                    className="inline-flex items-center gap-1 rounded-[var(--radius-sm)] border border-line-strong bg-surface-1 px-2.5 py-1 text-[11px] font-medium text-ink-1 transition-colors hover:border-filament hover:text-filament focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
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
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-surface-1 px-3.5 py-2 text-xs text-ink-3">
                    <span>
                      Embedded frame for <strong className="text-ink-2">{activeUrl}</strong> — sites with{' '}
                      <code className="font-mono text-ink-2">X-Frame-Options</code> / CSP block embedding; use{' '}
                      <strong className="text-ink-2">Open site ↗</strong> if blank.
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
                <div className="p-4">
                  <h3 className="text-sm font-semibold text-ink-1">{simulated.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-ink-2">{simulated.summary}</p>

                  {simulated.domain.startsWith('google.com') && onQuickVisit && (
                    <form onSubmit={handleGoogleSearch} className="mt-3 flex max-w-md items-center gap-2">
                      <div className="flex flex-1 items-center gap-2 rounded-[var(--radius-sm)] border border-line bg-surface-1 px-2.5 py-1.5 focus-within:border-filament">
                        <Search size={13} className="text-ink-3" aria-hidden="true" />
                        <input
                          value={googleQuery}
                          onChange={(e) => setGoogleQuery(e.target.value)}
                          placeholder="Search Google inside simulator..."
                          aria-label="Simulated Google search"
                          className="min-w-0 flex-1 bg-transparent text-xs text-ink-1 outline-none placeholder:text-ink-4"
                        />
                      </div>
                      <button
                        type="submit"
                        className="rounded-[var(--radius-sm)] border border-filament/40 bg-filament-quiet px-3 py-1.5 text-xs font-medium text-ink-1 transition-colors hover:bg-filament/20"
                      >
                        Search
                      </button>
                    </form>
                  )}

                  {onQuickVisit && simulated.links.length > 0 && (
                    <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                      {simulated.links.map((link) => (
                        <button
                          key={`${link.label}-${link.url}`}
                          type="button"
                          onClick={() => onQuickVisit(link.url)}
                          className="flex flex-col rounded-[var(--radius-md)] border border-line bg-surface-1 px-3 py-2 text-left transition-colors hover:border-filament/60 hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                        >
                          <span className="truncate text-xs font-medium text-filament">
                            {link.label} →
                          </span>
                          <span className="mt-0.5 truncate text-[11px] text-ink-3">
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
        </div>

        {/* Pruned Forward History Notice */}
        <AnimatePresence>
          {prunedNodes.length > 0 && (
            <motion.div
              key={`pruned-banner-${prunedSeq}`}
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16 }}
              className="flex items-center justify-between gap-2 rounded-[var(--radius-md)] border border-ghost/45 bg-ghost-quiet px-3 py-2 text-xs text-ghost"
            >
              <span className="inline-flex min-w-0 items-center gap-2">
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
                  className="shrink-0 rounded p-0.5 text-ghost/80 transition-colors hover:bg-ghost/15 hover:text-ghost"
                >
                  <X size={13} aria-hidden="true" />
                </button>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Interactive Graph Canvas (strictly holds radial dot-grid + marching-ants SVG connectors) */}
        <div className="dll-canvas-bg rounded-[var(--radius-lg)] border border-line bg-well p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.08em] text-ink-3">
                <GitBranch size={12} className="text-filament" aria-hidden="true" />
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
                    className="inline-flex items-center rounded-full border border-ghost/50 bg-ghost-quiet px-2 py-0.5 font-mono text-[11px] font-semibold text-ghost tabular-nums"
                  >
                    −{prunedNodes.length} pruned
                  </motion.span>
                )}
              </AnimatePresence>
            </div>
            <span className="font-mono text-xs text-ink-3">
              {forwardCount > 0
                ? `${forwardCount} forward — next VISIT prunes tail`
                : 'Cursor at tail — Back moves cursor, Visit appends'}
            </span>
          </div>

          <LayoutGroup id={`dll-chain-${tab.id}`}>
            <div
              role="list"
              aria-label="Interactive doubly linked history list"
              className="bhtce-scroll flex items-center gap-1.5 overflow-x-auto py-1 pb-2"
            >
              {/* HEAD anchor */}
              <div
                title="head.prevId = null"
                className="shrink-0 cursor-default select-none rounded-[var(--radius-sm)] border border-line bg-surface-2 px-1.5 py-1 font-mono text-[11px] text-ink-3"
              >
                HEAD
              </div>
              <div className="flex shrink-0 items-center text-filament/70" aria-hidden="true">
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
                      className="flex shrink-0 items-center gap-1"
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
                        className={`group relative flex w-[144px] shrink-0 flex-col rounded-[var(--radius-md)] border p-2 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${
                          isCurrent
                            ? 'cursor-default border-transparent bg-cursor-quiet'
                            : isForward
                              ? 'cursor-pointer border-dashed border-ghost/55 bg-ghost-quiet opacity-80 hover:border-ghost hover:opacity-100'
                              : 'cursor-pointer border-line bg-surface-2 hover:border-filament/70 hover:bg-surface-3'
                        }`}
                      >
                        {isCurrent && (
                          <motion.span
                            layoutId="current-pointer"
                            transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                            aria-hidden="true"
                            className="pointer-events-none absolute -inset-[1px] rounded-[var(--radius-md)] border-2 border-cursor shadow-[0_0_24px_-4px_var(--color-cursor)]"
                          />
                        )}

                        <div className="relative z-10 flex items-center justify-between gap-1">
                          <span className="truncate font-mono text-[11px] text-ink-3 tabular-nums">
                            #{String(nodeIndex + 1).padStart(2, '0')} · {node.id}
                          </span>
                          {isCurrent && (
                            <span className="shrink-0 rounded bg-cursor/20 px-1 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wide text-cursor">
                              now
                            </span>
                          )}
                          {isForward && (
                            <span className="shrink-0 rounded bg-ghost/15 px-1 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wide text-ghost">
                              fwd
                            </span>
                          )}
                        </div>

                        <p className="relative z-10 mt-1 truncate text-[13px] font-medium text-ink-1">
                          {node.title}
                        </p>
                        <p className="relative z-10 truncate font-mono text-[11px] text-ink-3">
                          {shortHost(node.url)}
                        </p>

                        <div className="relative z-10 mt-1.5 flex items-center justify-between gap-1 border-t border-line/80 pt-1 font-mono text-[10px] text-ink-3">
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

              <div className="flex shrink-0 items-center text-filament/70" aria-hidden="true">
                <ArrowRight size={12} />
              </div>
              <div
                title="tail.nextId = null"
                className="shrink-0 cursor-default select-none rounded-[var(--radius-sm)] border border-line bg-surface-2 px-1.5 py-1 font-mono text-[11px] text-ink-3"
              >
                TAIL
              </div>

              {/* Ghosted / Faded Pruned Forward Nodes */}
              {prunedNodes.length > 0 && (
                <div className="ml-1 flex shrink-0 items-center gap-1.5 border-l border-dashed border-ghost/40 pl-2">
                  {prunedNodes.map((ghost) => (
                    <motion.div
                      key={`pruned-${ghost.id}`}
                      initial={{ opacity: 0.9, scale: 0.94 }}
                      animate={{ opacity: 0.6, scale: 1 }}
                      transition={{ duration: 0.22 }}
                      title={`Pruned forward node: ${ghost.title} (${ghost.url})`}
                      className="flex w-[124px] shrink-0 cursor-default select-none flex-col rounded-[var(--radius-md)] border border-dashed border-ghost/45 bg-ghost-quiet/60 p-2"
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="truncate font-mono text-[10px] text-ghost/85">
                          {ghost.id}
                        </span>
                        <span className="shrink-0 rounded bg-ghost/15 px-1 py-0.5 font-mono text-[9px] font-semibold uppercase text-ghost">
                          PRUNED
                        </span>
                      </div>
                      <p className="mt-1 truncate text-xs font-medium text-ink-2 line-through">
                        {ghost.title}
                      </p>
                      <p className="truncate font-mono text-[11px] text-ink-3 line-through">
                        {shortHost(ghost.url)}
                      </p>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>
          </LayoutGroup>

          {/* Active Node Pointer Metadata Strip */}
          {page && (
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-line pt-2.5 font-mono text-xs text-ink-3">
              <span>
                currentId: <strong className="text-cursor">{page.id}</strong>
              </span>
              <span>
                prevId: <strong className="text-ink-2">{page.prevId ?? 'null'}</strong>
              </span>
              <span>
                nextId: <strong className="text-ink-2">{page.nextId ?? 'null'}</strong>
              </span>
              <span>
                headId: <strong className="text-ink-2">{tab.history.headId ?? 'null'}</strong>
              </span>
              <span>
                tailId: <strong className="text-ink-2">{tab.history.tailId ?? 'null'}</strong>
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
