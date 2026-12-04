import { useState } from 'react';
import { LayoutGroup, motion } from 'framer-motion';
import { ArrowUpRight, ChevronDown, ChevronLeft, ChevronRight, Globe, Mail, Plus, Shuffle, X } from 'lucide-react';
import type { Tab } from '../../types/engine';
import type { CycleDirection, CycleMode } from '../../engine';
import { readHistoryChain, tabLabel } from '../../engine';
import { LANDING_FOOTER } from '../../content/landing';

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
  const [mobileExpanded, setMobileExpanded] = useState(false);

  return (
    <aside
      aria-label="Workspace rail"
      className="flex select-none flex-col justify-between rounded-2xl border border-[var(--studio-rail-border)] bg-[linear-gradient(180deg,var(--studio-rail-bg)_0%,var(--studio-rail-bg-end)_100%)] text-[var(--studio-rail-text)] shadow-[var(--studio-card-shadow)] lg:sticky lg:top-20 lg:max-h-[calc(100vh-6.25rem)] lg:w-[248px] lg:shrink-0 lg:overflow-y-auto"
    >
      <div className="p-4">
        {/* Top Section — Open Tabs */}
        <div className="flex items-center justify-between gap-2">
          <span className="font-editorial-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--studio-rail-muted)]">
            Tabs ({tabs.length})
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onOpenTab}
              aria-label="Open a new tab"
              title="Open a new tab (Alt+T)"
              className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[var(--studio-rail-active)] px-2.5 py-1 text-[11px] font-semibold text-white transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <Plus size={12} aria-hidden="true" />
              <span>New</span>
            </button>
            <button
              type="button"
              onClick={() => setMobileExpanded((prev) => !prev)}
              aria-expanded={mobileExpanded}
              aria-label="Toggle cycling and MRU stack"
              className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[var(--studio-rail-surface)] text-[var(--studio-rail-muted)] lg:hidden"
            >
              <ChevronDown
                size={13}
                aria-hidden="true"
                className={`transition-transform ${mobileExpanded ? 'rotate-180' : ''}`}
              />
            </button>
          </div>
        </div>

        {/* Vertical on desktop, horizontal scroll pill strip on mobile */}
        <LayoutGroup id="studio-tab-strip">
          <div
            role="tablist"
            aria-label="Open browser tabs"
            className="bhtce-scroll mt-3 flex gap-1.5 overflow-x-auto pb-1 lg:flex-col lg:overflow-x-visible lg:pb-0"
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
                  className={`group relative flex shrink-0 items-center gap-2 rounded-xl px-2.5 py-2 transition-colors lg:w-full ${
                    isActive
                      ? 'text-white'
                      : 'bg-[var(--studio-rail-surface)] text-[var(--studio-rail-muted)] hover:bg-white/10 hover:text-white lg:bg-transparent'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="active-tab-pill"
                      transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 rounded-xl bg-[var(--studio-rail-active)] shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]"
                    />
                  )}

                  <button
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    title={label}
                    onClick={() => onSwitchTab(tab.id)}
                    className="relative z-10 flex min-w-0 flex-1 items-center gap-2 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                  >
                    <span
                      className={`h-2 w-2 shrink-0 rounded-full ${
                        isActive ? 'bg-[#E59224]' : 'bg-[var(--studio-rail-muted)]/55'
                      }`}
                      aria-hidden="true"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-xs font-medium">{title}</span>
                      <span className="hidden font-editorial-mono text-[10px] opacity-75 lg:block">
                        {tabLabel(tab.id)}
                      </span>
                    </span>
                    <span className="shrink-0 rounded-full bg-black/25 px-1.5 py-0.5 font-editorial-mono text-[10px] tabular-nums">
                      {nodeCount}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onCloseTab(tab.id)}
                    aria-label={`Close ${tabLabel(tab.id)}`}
                    title={`Close ${tabLabel(tab.id)}`}
                    className={`relative z-10 shrink-0 rounded-full p-1 transition-opacity focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-white ${
                      isActive
                        ? 'text-white/80 opacity-100 hover:bg-white/15 hover:text-white'
                        : 'text-[var(--studio-rail-muted)] opacity-70 hover:bg-white/15 hover:text-white lg:opacity-0 lg:group-hover:opacity-100'
                    }`}
                  >
                    <X size={11} aria-hidden="true" />
                  </button>
                </div>
              );
            })}
          </div>
        </LayoutGroup>

        {/* Middle Section — Tab Cycling & Live MRU Stack */}
        <div
          className={`mt-5 border-t border-[var(--studio-rail-border)] pt-4 ${
            mobileExpanded ? 'block' : 'hidden lg:block'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-editorial-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--studio-rail-muted)]">
              <Shuffle size={11} className="text-[#E59224]" aria-hidden="true" />
              Tab Cycling
            </span>
          </div>

          <div
            role="group"
            aria-label="Window tab cycling controls"
            className="mt-2.5 flex flex-col gap-2"
          >
            {/* Dark-surface segmented toggle */}
            <div className="grid grid-cols-2 rounded-full border border-[var(--studio-rail-border)] bg-[var(--studio-rail-surface)] p-0.5 text-xs">
              <button
                type="button"
                onClick={() => onChangeCycleMode('LINEAR')}
                aria-pressed={cycleMode === 'LINEAR'}
                className={`rounded-full px-2.5 py-1 font-medium transition-colors ${
                  cycleMode === 'LINEAR'
                    ? 'bg-[var(--studio-rail-active)] text-white'
                    : 'text-[var(--studio-rail-muted)] hover:text-white'
                }`}
              >
                Linear
              </button>
              <button
                type="button"
                onClick={() => onChangeCycleMode('MRU')}
                aria-pressed={cycleMode === 'MRU'}
                className={`rounded-full px-2.5 py-1 font-medium transition-colors ${
                  cycleMode === 'MRU'
                    ? 'bg-[#E59224] text-[#210936]'
                    : 'text-[var(--studio-rail-muted)] hover:text-white'
                }`}
              >
                MRU
              </button>
            </div>

            {/* Sleek < Cycle > pill controls */}
            <div className="flex items-center justify-between rounded-full border border-[var(--studio-rail-border)] bg-[var(--studio-rail-surface)] p-0.5">
              <button
                type="button"
                onClick={() => onCycle('PREV', cycleMode)}
                title={`Cycle previous tab (${cycleMode.toLowerCase()} order · Alt+[)`}
                aria-label="Cycle previous tab"
                className="flex h-7 w-8 items-center justify-center rounded-full text-[var(--studio-rail-muted)] transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-white"
              >
                <ChevronLeft size={14} aria-hidden="true" />
              </button>
              <span className="font-editorial-mono text-[10px] font-medium uppercase tracking-[0.08em] text-[var(--studio-rail-muted)]">
                Cycle {cycleMode}
              </span>
              <button
                type="button"
                onClick={() => onCycle('NEXT', cycleMode)}
                title={`Cycle next tab (${cycleMode.toLowerCase()} order · Alt+])`}
                aria-label="Cycle next tab"
                className="flex h-7 w-8 items-center justify-center rounded-full text-[var(--studio-rail-muted)] transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-white"
              >
                <ChevronRight size={14} aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Live Vertical MRU Stack */}
          <div className="mt-4">
            <div className="mb-2 flex items-center justify-between text-[10px] text-[var(--studio-rail-muted)]">
              <span className="font-editorial-mono font-semibold uppercase tracking-[0.12em]">
                MRU Stack
              </span>
              <span className="font-editorial-mono opacity-80">recent → old</span>
            </div>

            <div
              role="list"
              aria-label="Most recently used tab order"
              className="space-y-1.5"
            >
              {mruOrder.map((tabId, rank) => {
                const tab = tabs.find((item) => item.id === tabId);
                const isActive = tabId === activeTabId;
                const title = tab ? activePageTitle(tab) : 'Unknown';

                return (
                  <motion.button
                    key={tabId}
                    layout
                    transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                    type="button"
                    role="listitem"
                    onClick={() => onSwitchTab(tabId)}
                    title={`Rank #${rank + 1} · ${tabLabel(tabId)} (${title}) — click to promote to #1`}
                    className={`flex w-full items-center justify-between gap-2 rounded-xl border px-2.5 py-1.5 text-left text-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
                      isActive
                        ? 'border-[#E59224]/60 bg-[#E59224]/15 text-white'
                        : 'border-white/10 bg-[var(--studio-rail-surface)] text-[var(--studio-rail-muted)] hover:border-white/25 hover:text-white'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="font-editorial-mono text-[11px] font-semibold tabular-nums opacity-85">
                        #{rank + 1}
                      </span>
                      <div className="min-w-0">
                        <span className="block truncate font-medium">{tabLabel(tabId)}</span>
                        <span className="block truncate text-[10px] opacity-75">{title}</span>
                      </div>
                    </div>
                    {rank === 0 && (
                      <span className="shrink-0 rounded-full bg-[#E59224] px-2 py-0.5 font-editorial-mono text-[10px] font-semibold text-[#210936]">
                        now
                      </span>
                    )}
                  </motion.button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Quick Footer Info + Theme-Safe Portfolio Box */}
      <div className="hidden border-t border-[var(--studio-rail-border)] px-4 py-3 text-[11px] text-[var(--studio-rail-muted)] lg:block">
        <p className="font-editorial-mono">Cmd+K for commands</p>
        <p className="mt-0.5 flex items-center gap-1.5 text-[10px] opacity-80">
          <span className="h-1.5 w-1.5 rounded-full bg-[#34D399]" aria-hidden="true" />
          Pure Reducer · O(1)
        </p>

        <div className="mt-3 rounded-xl border border-white/15 bg-[var(--studio-rail-surface)] p-2.5">
          <a
            href={LANDING_FOOTER.portfolioUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between gap-1.5 rounded-lg bg-[var(--studio-rail-active)] px-2.5 py-1.5 text-[11px] font-medium text-white transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <span className="inline-flex min-w-0 items-center gap-1.5 truncate">
              <Globe size={11} className="shrink-0" aria-hidden="true" />
              <span className="truncate">{LANDING_FOOTER.portfolioLabel}</span>
            </span>
            <ArrowUpRight size={11} className="shrink-0" aria-hidden="true" />
          </a>
          <a
            href={`mailto:${LANDING_FOOTER.email}`}
            className="mt-1.5 flex items-center gap-1.5 truncate px-1 font-editorial-mono text-[10px] text-[var(--studio-rail-muted)] transition-colors hover:text-white"
            title={LANDING_FOOTER.email}
          >
            <Mail size={10} className="shrink-0" aria-hidden="true" />
            <span className="truncate">{LANDING_FOOTER.email}</span>
          </a>
        </div>
      </div>
    </aside>
  );
}
