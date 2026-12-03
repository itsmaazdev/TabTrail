import { useLayoutEffect, useRef } from 'react';
import { ChevronLeft, ChevronRight, Plus, Shuffle, X } from 'lucide-react';
import type { Tab } from '../../types/engine';
import type { CycleDirection, CycleMode } from '../../engine';
import { readHistoryChain, tabLabel } from '../../engine';

interface TabStripProps {
  tabs: Tab[];
  activeTabId: string;
  mruOrder: string[];
  cycleMode: CycleMode;
  onChangeCycleMode: (mode: CycleMode) => void;
  onCycle: (direction: CycleDirection, mode: CycleMode) => void;
  onSwitchTab: (tabId: string) => void;
  onCloseTab: (tabId: string) => void;
  onOpenTab: () => void;
}

function activePageTitle(tab: Tab): string {
  if (tab.history.currentId && tab.history.nodes[tab.history.currentId]) {
    return tab.history.nodes[tab.history.currentId].title;
  }
  const chain = readHistoryChain(tab.history);
  return chain[chain.length - 1]?.title ?? 'New Tab';
}

export default function TabStrip({
  tabs,
  activeTabId,
  mruOrder,
  cycleMode,
  onChangeCycleMode,
  onCycle,
  onSwitchTab,
  onCloseTab,
  onOpenTab,
}: TabStripProps) {
  const mruItemRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const prevRectsRef = useRef<Map<string, DOMRect>>(new Map());

  // FLIP horizontal animation when MRU stack reorders
  useLayoutEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const nextRects = new Map<string, DOMRect>();
    mruOrder.forEach((tabId) => {
      const el = mruItemRefs.current.get(tabId);
      if (el) nextRects.set(tabId, el.getBoundingClientRect());
    });

    if (!prefersReduced) {
      mruOrder.forEach((tabId) => {
        const el = mruItemRefs.current.get(tabId);
        const prev = prevRectsRef.current.get(tabId);
        const next = nextRects.get(tabId);
        if (!el || !prev || !next) return;

        const dx = prev.left - next.left;
        const dy = prev.top - next.top;
        if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;

        el.style.transition = 'none';
        el.style.transform = `translate(${dx}px, ${dy}px)`;
        requestAnimationFrame(() => {
          el.style.transition = 'transform 320ms cubic-bezier(0.22, 1, 0.36, 1)';
          el.style.transform = '';
        });
      });
    }

    prevRectsRef.current = nextRects;
  }, [mruOrder]);

  return (
    <div className="select-none border-b border-line bg-well">
      {/* Window-Scope Top Bar: Open Tabs + New Tab + Linear/MRU Cycle Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 pt-2.5 pb-2">
        <div className="flex min-w-0 flex-1 items-center gap-1.5">
          <div
            role="tablist"
            aria-label="Open browser tabs"
            className="bhtce-scroll flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto pb-0.5"
          >
            {tabs.map((tab) => {
              const isActive = tab.id === activeTabId;
              const title = activePageTitle(tab);
              const label = `${tabLabel(tab.id)} · ${title}`;
              const nodeCount = readHistoryChain(tab.history).length;

              return (
                <div
                  key={tab.id}
                  role="presentation"
                  className={`group flex max-w-[190px] shrink-0 items-center gap-1.5 rounded-[var(--radius-sm)] border px-2.5 py-1.5 transition-colors ${
                    isActive
                      ? 'border-filament/50 bg-surface-2 text-ink-1 shadow-[inset_0_1px_0_rgba(154,140,255,0.22)]'
                      : 'border-line bg-surface-1 text-ink-3 hover:border-line-strong hover:text-ink-2'
                  }`}
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    title={label}
                    onClick={() => onSwitchTab(tab.id)}
                    className="flex min-w-0 flex-1 items-center gap-1.5 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                  >
                    <span
                      className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                        isActive ? 'bg-cursor' : 'bg-ink-4'
                      }`}
                      aria-hidden="true"
                    />
                    <span className="truncate text-xs font-medium">{label}</span>
                    <span className="shrink-0 font-mono text-[11px] text-ink-3 tabular-nums">
                      ({nodeCount})
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onCloseTab(tab.id)}
                    aria-label={`Close ${tabLabel(tab.id)}`}
                    title={`Close ${tabLabel(tab.id)}`}
                    className="shrink-0 rounded p-0.5 text-ink-3 transition-colors hover:bg-surface-3 hover:text-ink-1 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-focus"
                  >
                    <X size={12} aria-hidden="true" />
                  </button>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onOpenTab}
            aria-label="Open a new tab"
            title="Open a new tab"
            className="inline-flex shrink-0 items-center gap-1 rounded-[var(--radius-sm)] border border-dashed border-line-strong bg-surface-1 px-2.5 py-1.5 text-xs font-medium text-ink-2 transition-colors hover:border-filament hover:text-ink-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          >
            <Plus size={13} aria-hidden="true" />
            <span>New tab</span>
          </button>
        </div>

        {/* Window-Scope Tab Cycling Controls */}
        <div
          role="group"
          aria-label="Window tab cycling controls"
          className="flex shrink-0 items-center gap-1.5"
        >
          <div className="flex items-center rounded-[var(--radius-sm)] border border-line bg-surface-1 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => onChangeCycleMode('LINEAR')}
              aria-pressed={cycleMode === 'LINEAR'}
              className={`rounded px-2 py-0.5 font-medium transition-colors ${
                cycleMode === 'LINEAR'
                  ? 'bg-filament-quiet text-filament'
                  : 'text-ink-3 hover:text-ink-1'
              }`}
            >
              Linear
            </button>
            <button
              type="button"
              onClick={() => onChangeCycleMode('MRU')}
              aria-pressed={cycleMode === 'MRU'}
              className={`rounded px-2 py-0.5 font-medium transition-colors ${
                cycleMode === 'MRU'
                  ? 'bg-cursor-quiet text-cursor'
                  : 'text-ink-3 hover:text-ink-1'
              }`}
            >
              MRU
            </button>
          </div>

          <div className="flex items-center rounded-[var(--radius-sm)] border border-line bg-surface-1">
            <button
              type="button"
              onClick={() => onCycle('PREV', cycleMode)}
              title={`Cycle previous tab (${cycleMode.toLowerCase()} order)`}
              aria-label="Cycle previous tab"
              className="flex h-7 w-7 items-center justify-center border-r border-line text-ink-2 transition-colors hover:bg-surface-2 hover:text-ink-1 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-focus"
            >
              <ChevronLeft size={14} aria-hidden="true" />
            </button>
            <span className="px-2 text-[11px] font-medium uppercase tracking-[0.06em] text-ink-3">
              Cycle
            </span>
            <button
              type="button"
              onClick={() => onCycle('NEXT', cycleMode)}
              title={`Cycle next tab (${cycleMode.toLowerCase()} order)`}
              aria-label="Cycle next tab"
              className="flex h-7 w-7 items-center justify-center border-l border-line text-ink-2 transition-colors hover:bg-surface-2 hover:text-ink-1 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-focus"
            >
              <ChevronRight size={14} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* Prominent Animated Horizontal MRU Stack */}
      <div className="flex flex-wrap items-center gap-2 border-t border-line bg-surface-1/70 px-3 py-2">
        <span className="inline-flex shrink-0 items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.08em] text-ink-3">
          <Shuffle size={12} className="text-cursor" aria-hidden="true" />
          MRU Stack
        </span>
        <div
          role="list"
          aria-label="Most recently used tab order"
          className="bhtce-scroll flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto py-0.5"
        >
          {mruOrder.map((tabId, rank) => {
            const tab = tabs.find((item) => item.id === tabId);
            const isActive = tabId === activeTabId;
            const title = tab ? activePageTitle(tab) : 'Unknown';

            return (
              <button
                key={tabId}
                ref={(el) => {
                  if (el) mruItemRefs.current.set(tabId, el);
                  else mruItemRefs.current.delete(tabId);
                }}
                type="button"
                role="listitem"
                onClick={() => onSwitchTab(tabId)}
                title={`Rank #${rank + 1} · ${tabLabel(tabId)} (${title}) — click to promote to #1`}
                className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-2.5 py-1 text-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${
                  isActive
                    ? 'border-cursor/60 bg-cursor-quiet text-ink-1'
                    : 'border-line bg-surface-2 text-ink-2 hover:border-line-strong hover:text-ink-1'
                }`}
              >
                <span className="font-mono text-[11px] text-ink-3 tabular-nums">
                  #{rank + 1}
                </span>
                <span className="font-medium">{tabLabel(tabId)}</span>
                <span className="max-w-[110px] truncate text-[11px] text-ink-3">
                  {title}
                </span>
                {isActive && (
                  <span className="rounded-full bg-cursor/20 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-cursor">
                    now
                  </span>
                )}
              </button>
            );
          })}
        </div>
        <span className="hidden shrink-0 font-mono text-[11px] text-ink-3 lg:inline">
          most recent → oldest
        </span>
      </div>
    </div>
  );
}
