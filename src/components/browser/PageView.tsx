import { ArrowLeft, ArrowRight, Clock, GitBranch, Sparkles, X } from 'lucide-react';
import type { HistoryNode, Tab } from '../../types/engine';
import { readHistoryChain, tabLabel } from '../../engine';
import { formatClock } from '../inspector/meta';

interface PageViewProps {
  tab: Tab | undefined;
  prunedNodes?: HistoryNode[];
  onDismissPruned?: () => void;
  onJumpSteps?: (delta: number) => void;
  onQuickVisit?: (url: string) => void;
}

const QUICK_BOOKMARKS = [
  'github.com',
  'docs.python.org',
  'leetcode.com',
  'wikipedia.org',
  'react.dev',
  'about:newtab',
];

function shortHost(url: string): string {
  if (url === 'about:newtab') return 'about:newtab';
  return url.replace(/^https?:\/\//, '').replace(/\/$/, '');
}

export default function PageView({
  tab,
  prunedNodes = [],
  onDismissPruned,
  onJumpSteps,
  onQuickVisit,
}: PageViewProps) {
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

  return (
    <div className="relative bg-surface-1 px-4 py-4">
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
                {page?.url ?? 'about:newtab'}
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

        {/* Pruned Forward History Notice */}
        {prunedNodes.length > 0 && (
          <div className="bhtce-fade flex items-center justify-between gap-2 rounded-[var(--radius-md)] border border-ghost/40 bg-ghost-quiet px-3 py-2 text-xs text-ghost">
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
          </div>
        )}

        {/* Interactive Node-and-Edge Doubly-Linked List Canvas */}
        <div className="rounded-[var(--radius-lg)] border border-line bg-well p-3.5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.08em] text-ink-3">
              <GitBranch size={12} className="text-filament" aria-hidden="true" />
              Doubly-Linked List Canvas · Click any node to jump cursor
            </span>
            <span className="font-mono text-xs text-ink-3">
              {forwardCount > 0
                ? `${forwardCount} forward — next VISIT prunes tail`
                : 'Cursor at tail — Back moves cursor, Visit appends'}
            </span>
          </div>

          <div
            role="list"
            aria-label="Interactive doubly linked history list"
            className="bhtce-scroll flex items-center gap-2 overflow-x-auto pb-2"
          >
            {/* HEAD anchor */}
            <div
              title="head.prevId = null"
              className="shrink-0 rounded-[var(--radius-sm)] border border-line bg-surface-2 px-2 py-1 font-mono text-[11px] text-ink-3"
            >
              HEAD
            </div>
            <div className="flex shrink-0 items-center text-filament/70" aria-hidden="true">
              <span className="h-px w-3 bg-filament/50" />
              <ArrowRight size={12} className="-ml-1" />
            </div>

            {chain.map((node, nodeIndex) => {
              const isCurrent = page?.id === node.id;
              const isForward = currentIndex >= 0 && nodeIndex > currentIndex;
              const delta = currentIndex >= 0 ? nodeIndex - currentIndex : 0;

              return (
                <div key={node.id} role="listitem" className="flex shrink-0 items-center gap-2">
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
                    className={`bhtce-causal-in group flex w-[176px] shrink-0 flex-col rounded-[var(--radius-md)] border p-2.5 text-left transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${
                      isCurrent
                        ? 'border-cursor bg-cursor-quiet shadow-[0_0_24px_-10px_rgba(88,227,203,0.65)]'
                        : isForward
                          ? 'border-dashed border-ghost/55 bg-ghost-quiet opacity-80 hover:border-ghost hover:opacity-100'
                          : 'border-line bg-surface-2 hover:border-filament/70 hover:bg-surface-3'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="font-mono text-[11px] text-ink-3 tabular-nums">
                        #{String(nodeIndex + 1).padStart(2, '0')} · {node.id}
                      </span>
                      {isCurrent && (
                        <span className="rounded bg-cursor/20 px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wide text-cursor">
                          CURRENT
                        </span>
                      )}
                      {isForward && (
                        <span className="rounded bg-ghost/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wide text-ghost">
                          FWD
                        </span>
                      )}
                    </div>

                    <p className="mt-1.5 truncate text-[13px] font-medium text-ink-1">
                      {node.title}
                    </p>
                    <p className="truncate font-mono text-[11px] text-ink-3">
                      {shortHost(node.url)}
                    </p>

                    <div className="mt-2 flex items-center justify-between gap-1 border-t border-line/80 pt-1.5 font-mono text-[10px] text-ink-3">
                      <span className="truncate">← {node.prevId ?? 'null'}</span>
                      <span className="truncate">{node.nextId ?? 'null'} →</span>
                    </div>
                  </button>

                  {nodeIndex < chain.length - 1 && (
                    <div
                      aria-hidden="true"
                      className={`flex shrink-0 flex-col items-center font-mono text-[10px] ${
                        nodeIndex >= currentIndex ? 'text-ghost/75' : 'text-filament'
                      }`}
                    >
                      <span>next →</span>
                      <span>← prev</span>
                    </div>
                  )}
                </div>
              );
            })}

            <div className="flex shrink-0 items-center text-filament/70" aria-hidden="true">
              <span className="h-px w-3 bg-filament/50" />
              <ArrowRight size={12} className="-ml-1" />
            </div>
            <div
              title="tail.nextId = null"
              className="shrink-0 rounded-[var(--radius-sm)] border border-line bg-surface-2 px-2 py-1 font-mono text-[11px] text-ink-3"
            >
              TAIL
            </div>

            {/* Ghosted / Faded Pruned Forward Nodes */}
            {prunedNodes.length > 0 && (
              <div className="ml-1 flex shrink-0 items-center gap-2 border-l border-dashed border-ghost/40 pl-3">
                {prunedNodes.map((ghost) => (
                  <div
                    key={`pruned-${ghost.id}`}
                    title={`Pruned forward node: ${ghost.title} (${ghost.url})`}
                    className="bhtce-fade flex w-[156px] shrink-0 flex-col rounded-[var(--radius-md)] border border-dashed border-ghost/45 bg-ghost-quiet/60 p-2.5 opacity-55"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-mono text-[11px] text-ghost/80">
                        {ghost.id}
                      </span>
                      <span className="rounded bg-ghost/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-ghost">
                        PRUNED
                      </span>
                    </div>
                    <p className="mt-1 truncate text-xs font-medium text-ink-2 line-through">
                      {ghost.title}
                    </p>
                    <p className="truncate font-mono text-[11px] text-ink-3 line-through">
                      {shortHost(ghost.url)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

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
