import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Command,
  CornerDownLeft,
  Play,
  RotateCcw,
  Search,
  ShieldAlert,
  Wrench,
} from 'lucide-react';
import type { Tab } from '../../types/engine';
import type { FaultType } from '../../engine';
import { readHistoryChain, tabLabel } from '../../engine';
import type { PresetId } from '../../content/landing';
import { GUIDED_PRESETS } from '../../content/landing';
import { resolveSmartUrl } from './NavigationBar';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  tabs: Tab[];
  activeTabId: string;
  onSwitchTab: (tabId: string) => void;
  onVisitUrl: (url: string) => void;
  onRunPreset: (presetId: PresetId) => void;
  onInjectFault: (fault: FaultType) => void;
  onRepair: () => void;
  onReset: () => void;
}

interface PaletteItem {
  id: string;
  group: string;
  label: string;
  detail: string;
  badge?: string;
  tone?: 'default' | 'cursor' | 'fail' | 'pass';
  run: () => void;
}

function tabTitle(tab: Tab): string {
  if (tab.history.currentId && tab.history.nodes[tab.history.currentId]) {
    return tab.history.nodes[tab.history.currentId].title;
  }
  const chain = readHistoryChain(tab.history);
  return chain[chain.length - 1]?.title ?? 'New Tab';
}

export default function CommandPalette({
  open,
  onClose,
  tabs,
  activeTabId,
  onSwitchTab,
  onVisitUrl,
  onRunPreset,
  onInjectFault,
  onRepair,
  onReset,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [cursorIndex, setCursorIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setCursorIndex(0);
    const id = window.setTimeout(() => inputRef.current?.focus(), 10);
    return () => window.clearTimeout(id);
  }, [open]);

  const items = useMemo<PaletteItem[]>(() => {
    const trimmed = query.trim();
    const q = trimmed.toLowerCase();
    const list: PaletteItem[] = [];

    if (trimmed) {
      const resolved = resolveSmartUrl(trimmed);
      list.push({
        id: 'visit-query',
        group: 'Navigate',
        label: `Visit "${resolved}"`,
        detail: 'Open URL in active tab and append to history tail',
        badge: 'VISIT',
        tone: 'cursor',
        run: () => onVisitUrl(resolved),
      });
    }

    for (const tab of tabs) {
      const title = tabTitle(tab);
      const label = `Switch to ${tabLabel(tab.id)} · ${title}`;
      if (!q || label.toLowerCase().includes(q) || tab.id.toLowerCase().includes(q)) {
        list.push({
          id: `tab-${tab.id}`,
          group: 'Open Tabs',
          label,
          detail: tab.id === activeTabId ? 'Currently active tab' : 'Activate & promote to MRU #1',
          badge: tab.id === activeTabId ? 'ACTIVE' : 'TAB',
          tone: tab.id === activeTabId ? 'cursor' : 'default',
          run: () => onSwitchTab(tab.id),
        });
      }
    }

    for (const preset of GUIDED_PRESETS) {
      if (
        !q ||
        preset.title.toLowerCase().includes(q) ||
        preset.description.toLowerCase().includes(q)
      ) {
        list.push({
          id: `preset-${preset.id}`,
          group: 'Presets',
          label: `Load preset: ${preset.title}`,
          detail: preset.badge,
          badge: 'PRESET',
          run: () => onRunPreset(preset.id),
        });
      }
    }

    const faults: { fault: FaultType; label: string; detail: string }[] = [
      {
        fault: 'ORPHAN_NODE',
        label: 'Inject Fault: Orphan node',
        detail: 'Break INV_DLL_SYMMETRY with an unreachable node',
      },
      {
        fault: 'BROKEN_PREV_LINK',
        label: 'Inject Fault: Broken prev link',
        detail: 'Corrupt prevId pointer symmetry in active tab',
      },
      {
        fault: 'INVALID_ACTIVE_TAB',
        label: 'Inject Fault: Invalid active tab',
        detail: 'Point activeTabId to a missing tab id',
      },
    ];

    for (const f of faults) {
      if (!q || f.label.toLowerCase().includes(q) || f.fault.toLowerCase().includes(q)) {
        list.push({
          id: `fault-${f.fault}`,
          group: 'Fault Lab',
          label: f.label,
          detail: f.detail,
          badge: 'FAULT',
          tone: 'fail',
          run: () => onInjectFault(f.fault),
        });
      }
    }

    if (!q || 'repair state fix recover'.includes(q) || 'repair'.includes(q)) {
      list.push({
        id: 'repair-state',
        group: 'Fault Lab',
        label: 'Repair state',
        detail: 'Rebuild pointers, drop orphans, and restore 6/6 invariants',
        badge: 'REPAIR',
        tone: 'pass',
        run: onRepair,
      });
    }

    if (!q || 'reset session'.includes(q)) {
      list.push({
        id: 'reset-session',
        group: 'Fault Lab',
        label: 'Reset session',
        detail: 'Return to a clean 1-tab initial state',
        badge: 'RESET',
        run: onReset,
      });
    }

    return list;
  }, [activeTabId, onInjectFault, onRepair, onReset, onRunPreset, onSwitchTab, onVisitUrl, query, tabs]);

  useEffect(() => {
    setCursorIndex(0);
  }, [items.length, query]);

  const executeItem = (item: PaletteItem | undefined) => {
    if (!item) return;
    item.run();
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Spotlight command palette"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.14 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-start justify-center bg-[#210936]/45 px-4 pt-[12vh] backdrop-blur-xs"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: -10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: -6 }}
            transition={{ type: 'spring', stiffness: 520, damping: 35 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-[0_28px_80px_-20px_rgba(33,9,54,0.45)]"
          >
            <div className="flex items-center gap-2.5 border-b border-[var(--border-subtle)] px-4 py-3.5">
              <Search size={15} className="shrink-0 text-[var(--text-plum)]" aria-hidden="true" />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    e.preventDefault();
                    onClose();
                  } else if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    setCursorIndex((i) => (items.length === 0 ? 0 : (i + 1) % items.length));
                  } else if (e.key === 'ArrowUp') {
                    e.preventDefault();
                    setCursorIndex((i) =>
                      items.length === 0 ? 0 : (i - 1 + items.length) % items.length,
                    );
                  } else if (e.key === 'Enter') {
                    e.preventDefault();
                    executeItem(items[cursorIndex]);
                  }
                }}
                placeholder="Type a URL to visit, switch tab, load preset, or inject fault..."
                aria-label="Command palette search"
                className="min-w-0 flex-1 bg-transparent text-sm text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)]"
              />
              <kbd className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-2 py-0.5 font-editorial-mono text-[10px] text-[var(--text-muted)]">
                ESC
              </kbd>
            </div>

            <ul className="bhtce-scroll max-h-[340px] divide-y divide-[var(--border-subtle)] overflow-y-auto p-1.5">
              {items.length === 0 ? (
                <li className="px-4 py-8 text-center text-xs text-[var(--text-muted)]">
                  No matching commands.
                </li>
              ) : (
                items.map((item, idx) => {
                  const isFocused = idx === cursorIndex;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onMouseEnter={() => setCursorIndex(idx)}
                        onClick={() => executeItem(item)}
                        className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-colors ${
                          isFocused
                            ? 'bg-[var(--bg-pill-lavender)] text-[var(--text-primary)]'
                            : 'hover:bg-[var(--bg-surface-muted)]'
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span className="shrink-0 text-[var(--text-muted)]">
                            {item.tone === 'fail' ? (
                              <ShieldAlert size={14} className="text-fail" aria-hidden="true" />
                            ) : item.tone === 'pass' ? (
                              <Wrench size={14} className="text-[var(--studio-mint-text)]" aria-hidden="true" />
                            ) : item.group === 'Presets' ? (
                              <Play size={14} className="text-[var(--text-plum)]" aria-hidden="true" />
                            ) : item.id === 'reset-session' ? (
                              <RotateCcw size={14} className="text-[var(--text-secondary)]" aria-hidden="true" />
                            ) : (
                              <Command size={14} className="text-[var(--studio-now-text)]" aria-hidden="true" />
                            )}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-xs font-medium text-[var(--text-primary)]">
                              {item.label}
                            </p>
                            <p className="truncate text-[11px] text-[var(--text-muted)]">{item.detail}</p>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                          {item.badge && (
                            <span
                              className={`rounded-full px-2 py-0.5 font-editorial-mono text-[10px] font-semibold ${
                                item.tone === 'fail'
                                  ? 'bg-fail/10 text-fail'
                                  : item.tone === 'pass'
                                    ? 'bg-[var(--studio-mint-bg)] text-[var(--studio-mint-text)]'
                                    : item.tone === 'cursor'
                                      ? 'bg-[var(--studio-now-pill-bg)] text-[var(--studio-now-text)]'
                                      : 'bg-[var(--bg-pill-lavender)] text-[var(--text-plum)]'
                              }`}
                            >
                              {item.badge}
                            </span>
                          )}
                          {isFocused && (
                            <CornerDownLeft size={12} className="text-[var(--text-muted)]" aria-hidden="true" />
                          )}
                        </div>
                      </button>
                    </li>
                  );
                })
              )}
            </ul>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
