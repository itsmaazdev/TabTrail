import { AnimatePresence, motion } from 'framer-motion';
import { Shuffle } from 'lucide-react';
import type { Tab } from '../../types/engine';
import type { CycleDirection, CycleMode } from '../../engine';
import { readHistoryChain, tabLabel } from '../../engine';

interface TabCycleHudProps {
  visible: boolean;
  tabs: Tab[];
  mruOrder: string[];
  activeTabId: string;
  mode: CycleMode;
  direction: CycleDirection;
}

function tabTitle(tab: Tab): string {
  if (tab.history.currentId && tab.history.nodes[tab.history.currentId]) {
    return tab.history.nodes[tab.history.currentId].title;
  }
  const chain = readHistoryChain(tab.history);
  return chain[chain.length - 1]?.title ?? 'New Tab';
}

export default function TabCycleHud({
  visible,
  tabs,
  mruOrder,
  activeTabId,
  mode,
  direction,
}: TabCycleHudProps) {
  const orderedTabs: Tab[] =
    mode === 'MRU'
      ? mruOrder
          .map((id) => tabs.find((tab) => tab.id === id))
          .filter((tab): tab is Tab => Boolean(tab))
      : tabs;

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          role="status"
          aria-live="polite"
          aria-label={`Tab cycling HUD (${mode} ${direction})`}
          initial={{ opacity: 0, y: 12, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 8, scale: 0.97 }}
          transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
          className="pointer-events-none fixed bottom-6 left-1/2 z-50 w-[min(92vw,580px)] -translate-x-1/2 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)]/95 px-4 py-3 shadow-[0_24px_60px_-18px_rgba(42,15,66,0.32)] backdrop-blur-md"
        >
          <div className="mb-2.5 flex items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-editorial font-bold text-[var(--text-primary)]">
              <Shuffle size={13} className="text-[var(--text-plum)]" aria-hidden="true" />
              Tab Cycle Ring
            </span>
            <div className="flex items-center gap-1.5 font-editorial-mono text-[11px]">
              <span
                className={`rounded-full px-2 py-0.5 font-semibold ${
                  mode === 'MRU'
                    ? 'bg-[var(--studio-now-pill-bg)] text-[var(--studio-now-text)]'
                    : 'bg-[var(--bg-pill-lavender)] text-[var(--text-plum)]'
                }`}
              >
                {mode}
              </span>
              <span className="text-[var(--text-muted)]">{direction}</span>
            </div>
          </div>

          <div className="bhtce-scroll flex items-center gap-2 overflow-x-auto pb-0.5">
            {orderedTabs.map((tab, index) => {
              const isActive = tab.id === activeTabId;
              return (
                <div
                  key={tab.id}
                  className={`flex min-w-[116px] max-w-[150px] shrink-0 flex-col rounded-xl border px-3 py-2 transition-colors ${
                    isActive
                      ? 'border-[var(--studio-now-border)] bg-[var(--studio-now-bg)] text-[var(--text-primary)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-[var(--text-muted)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 font-editorial-mono text-[10px]">
                    <span>#{index + 1}</span>
                    {isActive && (
                      <span className="font-semibold text-[var(--studio-now-text)]">ACTIVE</span>
                    )}
                  </div>
                  <p className="mt-1 truncate text-xs font-semibold text-[var(--text-primary)]">
                    {tabLabel(tab.id)}
                  </p>
                  <p className="truncate font-editorial-mono text-[11px] text-[var(--text-muted)]">
                    {tabTitle(tab)}
                  </p>
                </div>
              );
            })}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
