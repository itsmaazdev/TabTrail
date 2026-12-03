import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Activity, CheckCircle2, Clock, Eye, ShieldAlert, XCircle } from 'lucide-react';
import type { ActionRecord } from '../../types/engine';
import type { BrowserEngineState } from '../../engine';
import { INVARIANT_LABELS, INVARIANT_ORDER, tabLabel } from '../../engine';
import { handlePointerGlow } from '../../lib/usePointerGlow';
import { ACTION_TONES, STATUS_TONES, formatClock } from './meta';

interface ActionLogPanelProps {
  records: ActionRecord[];
  snapshots?: Record<number, BrowserEngineState>;
  previewSeq?: number | null;
  onPreviewSeq?: (seq: number | null) => void;
}

const PILL = 'inline-block rounded border px-1.5 py-0.5 text-[10px] font-semibold tracking-wide';

function countTotalNodes(state: BrowserEngineState): number {
  return state.tabs.reduce((total, tab) => total + Object.keys(tab.history.nodes).length, 0);
}

function findPreviousSnapshot(
  seq: number,
  snapshots: Record<number, BrowserEngineState>,
): { prevSeq: number; state: BrowserEngineState } | null {
  for (let s = seq - 1; s >= 0; s -= 1) {
    if (snapshots[s]) return { prevSeq: s, state: snapshots[s] };
  }
  return null;
}

function buildStateDiffSummary(
  record: ActionRecord,
  snapshots?: Record<number, BrowserEngineState>,
): { prevSeq: number; lines: string[] } | null {
  if (!snapshots) return null;
  const after = snapshots[record.seq];
  const prev = findPreviousSnapshot(record.seq, snapshots);
  if (!after || !prev) return null;
  const before = prev.state;

  if (record.status === 'BLOCKED' || record.status === 'ERROR') {
    return {
      prevSeq: prev.prevSeq,
      lines: ['State unchanged — action rejected before mutating tabs or history'],
    };
  }

  const lines: string[] = [];
  if (before.activeTabId !== after.activeTabId) {
    lines.push(
      `Active tab: ${tabLabel(before.activeTabId)} → ${tabLabel(after.activeTabId)}`,
    );
  }
  const tabDelta = after.tabs.length - before.tabs.length;
  if (tabDelta !== 0) {
    lines.push(
      `Open tabs: ${before.tabs.length} → ${after.tabs.length} (${tabDelta > 0 ? `+${tabDelta}` : tabDelta})`,
    );
  }
  const nodeDelta = countTotalNodes(after) - countTotalNodes(before);
  if (nodeDelta !== 0) {
    lines.push(
      `Total history nodes: ${countTotalNodes(before)} → ${countTotalNodes(after)} (${nodeDelta > 0 ? `+${nodeDelta}` : nodeDelta})`,
    );
  }
  if (record.truncatedCount > 0) {
    lines.push(`Forward history pruned: −${record.truncatedCount} node(s)`);
  }
  const prevTop = before.mruOrder[0];
  const nextTop = after.mruOrder[0];
  if (prevTop && nextTop && prevTop !== nextTop) {
    lines.push(`MRU #1 promoted: ${tabLabel(prevTop)} → ${tabLabel(nextTop)}`);
  }

  if (lines.length === 0) {
    const activeTabBefore = before.tabs.find((t) => t.id === before.activeTabId);
    const activeTabAfter = after.tabs.find((t) => t.id === after.activeTabId);
    if (
      activeTabBefore &&
      activeTabAfter &&
      activeTabBefore.history.currentId !== activeTabAfter.history.currentId
    ) {
      lines.push(
        `Cursor moved: ${activeTabBefore.history.currentId ?? 'null'} → ${activeTabAfter.history.currentId ?? 'null'}`,
      );
    } else {
      lines.push('No structural pointer delta recorded');
    }
  }

  return { prevSeq: prev.prevSeq, lines };
}

export default function ActionLogPanel({
  records,
  snapshots,
  previewSeq = null,
  onPreviewSeq,
}: ActionLogPanelProps) {
  const [selectedSeq, setSelectedSeq] = useState<number | null>(null);
  const seenSeqsRef = useRef<Set<number>>(new Set(records.map((r) => r.seq)));
  const [freshSeqs, setFreshSeqs] = useState<Set<number>>(new Set());

  useEffect(() => {
    const newlyAdded: number[] = [];
    for (const r of records) {
      if (!seenSeqsRef.current.has(r.seq)) {
        seenSeqsRef.current.add(r.seq);
        newlyAdded.push(r.seq);
      }
    }
    if (newlyAdded.length > 0) {
      setFreshSeqs(new Set(newlyAdded));
    }
  }, [records]);

  const visible = [...records].slice(-150).reverse();
  const activeRecord =
    records.find((r) => r.seq === selectedSeq) ?? records[records.length - 1] ?? null;

  const diff = activeRecord ? buildStateDiffSummary(activeRecord, snapshots) : null;
  const hasSnapshot = Boolean(activeRecord && snapshots?.[activeRecord.seq]);
  const isPreviewingSelected = Boolean(
    activeRecord && previewSeq !== null && previewSeq === activeRecord.seq,
  );

  return (
    <section
      onMouseMove={handlePointerGlow}
      className="theme-panel bento-glow overflow-hidden rounded-[var(--radius-lg)] border border-line bg-surface-1"
    >
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-3.5">
        <div className="flex items-center gap-2">
          <Activity size={15} className="text-filament" aria-hidden="true" />
          <div>
            <h2 className="text-sm font-semibold text-ink-1">Action log</h2>
            <p className="text-xs text-ink-3">
              Click any row to inspect invariants, state diff, or time-travel
            </p>
          </div>
        </div>
        <span className="rounded-[var(--radius-sm)] border border-line bg-surface-2 px-2 py-1 font-mono text-xs text-ink-2 tabular-nums">
          {records.length} record{records.length === 1 ? '' : 's'}
        </span>
      </header>

      {records.length === 0 ? (
        <div className="px-4 py-10 text-center text-xs text-ink-3">
          No actions yet — visit a page, open a tab, or run a batch script.
        </div>
      ) : (
        <>
          <ul
            aria-label="Action log entries"
            className="bhtce-scroll max-h-[300px] divide-y divide-line overflow-y-auto"
          >
            {visible.map((record) => {
              const isSelected = activeRecord?.seq === record.seq;
              const allPassed = record.invariantSummary.failed === 0;
              const isFresh = freshSeqs.has(record.seq);
              const flashClass =
                record.status === 'ERROR'
                  ? 'bg-fail/20'
                  : record.status === 'BLOCKED'
                    ? 'bg-warn/20'
                    : 'bg-pass/20';

              return (
                <motion.li
                  key={record.seq}
                  initial={isFresh ? { opacity: 0, y: -8 } : false}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                  className="relative"
                >
                  {isFresh && (
                    <motion.span
                      aria-hidden="true"
                      initial={{ opacity: 1 }}
                      animate={{ opacity: 0 }}
                      transition={{ duration: 0.4, ease: 'easeOut' }}
                      className={`pointer-events-none absolute inset-0 ${flashClass}`}
                    />
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedSeq((prev) => (prev === record.seq ? null : record.seq))
                    }
                    className={`relative z-10 flex w-full flex-col gap-1.5 px-3.5 py-2.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-focus ${
                      isSelected ? 'bg-filament-quiet/70' : 'hover:bg-surface-2/80'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-mono text-[11px] font-medium text-ink-3 tabular-nums">
                          #{record.seq}
                        </span>
                        <span className={`${PILL} ${ACTION_TONES[record.actionType]}`}>
                          {record.actionType}
                        </span>
                        <span className="text-xs text-ink-2">
                          {record.tabId ? tabLabel(record.tabId) : '—'}
                        </span>
                        <span className={`${PILL} ${STATUS_TONES[record.status]}`}>
                          {record.status}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <span
                          className={`font-mono text-[11px] font-semibold tabular-nums ${
                            allPassed ? 'text-pass' : 'text-fail'
                          }`}
                          title={
                            allPassed
                              ? 'All invariants passed'
                              : `Failing: ${record.invariantSummary.failedIds.join(', ')}`
                          }
                        >
                          {record.invariantSummary.passed}/{record.invariantSummary.total}
                        </span>
                        <span className="font-mono text-[11px] text-ink-3 tabular-nums">
                          {formatClock(record.timestamp)}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="min-w-0 flex-1 text-xs leading-snug text-ink-2">
                        {record.message}
                      </p>
                      {record.truncatedCount > 0 && (
                        <span className="shrink-0 rounded bg-ghost-quiet px-1.5 py-0.5 font-mono text-[10px] text-ghost">
                          −{record.truncatedCount} fwd
                        </span>
                      )}
                    </div>
                  </button>
                </motion.li>
              );
            })}
          </ul>

          {/* Interactive Selected Action Inspector: Invariant Highlights + State Diff + Time-Travel */}
          {activeRecord && (
            <div className="border-t border-line bg-well p-3.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono font-semibold text-filament tabular-nums">
                    seq {activeRecord.seq}
                  </span>
                  <span className={`${PILL} ${ACTION_TONES[activeRecord.actionType]}`}>
                    {activeRecord.actionType}
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono text-[11px] text-ink-3">
                    <Clock size={11} aria-hidden="true" />
                    {formatClock(activeRecord.timestamp)}
                  </span>
                </div>

                {onPreviewSeq && hasSnapshot && (
                  <button
                    type="button"
                    onClick={() =>
                      onPreviewSeq(isPreviewingSelected ? null : activeRecord.seq)
                    }
                    className={`inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                      isPreviewingSelected
                        ? 'border-cursor bg-cursor-quiet text-cursor'
                        : 'border-line-strong bg-surface-2 text-ink-1 hover:border-filament'
                    }`}
                  >
                    <Eye size={12} aria-hidden="true" />
                    {isPreviewingSelected ? 'Exit time-travel' : 'Time-travel preview'}
                  </button>
                )}
              </div>

              <p className="mt-2 text-ink-1">{activeRecord.message}</p>

              {/* State Diff */}
              {diff && diff.lines.length > 0 && (
                <div className="mt-3 rounded-[var(--radius-sm)] border border-line bg-surface-1 p-2.5">
                  <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-ink-3">
                    State diff (seq {diff.prevSeq} → seq {activeRecord.seq})
                  </p>
                  <ul className="space-y-1 font-mono text-[11px] text-ink-2">
                    {diff.lines.map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Invariant Highlights for Selected Record */}
              <div className="mt-2.5 rounded-[var(--radius-sm)] border border-line bg-surface-1 p-2.5">
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-ink-3">
                    Invariant checks ({activeRecord.invariantSummary.passed}/
                    {activeRecord.invariantSummary.total})
                  </span>
                  {activeRecord.invariantSummary.failed > 0 && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-fail">
                      <ShieldAlert size={11} aria-hidden="true" />
                      {activeRecord.invariantSummary.failed} violation(s)
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
                  {INVARIANT_ORDER.map((id) => {
                    const failed = activeRecord.invariantSummary.failedIds.includes(id);
                    return (
                      <div
                        key={id}
                        className={`flex items-center gap-1.5 rounded px-1.5 py-0.5 text-[11px] ${
                          failed ? 'bg-fail/15 text-fail' : 'text-ink-2'
                        }`}
                      >
                        {failed ? (
                          <XCircle size={12} className="shrink-0 text-fail" aria-hidden="true" />
                        ) : (
                          <CheckCircle2
                            size={12}
                            className="shrink-0 text-pass"
                            aria-hidden="true"
                          />
                        )}
                        <span className="truncate">{INVARIANT_LABELS[id]}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {records.length > 150 && (
        <p className="border-t border-line px-4 py-2 text-xs text-ink-3">
          Showing the latest 150 of {records.length} records.
        </p>
      )}
    </section>
  );
}
