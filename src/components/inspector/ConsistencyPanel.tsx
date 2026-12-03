import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2, FlaskConical, ShieldCheck, Wrench, XCircle } from 'lucide-react';
import type { InvariantResult } from '../../types/engine';
import type { FaultType } from '../../engine/contract';
import { handlePointerGlow } from '../../lib/usePointerGlow';

interface ConsistencyPanelProps {
  invariants: InvariantResult[];
  onRepair: () => void;
  onInjectFault: (fault: FaultType) => void;
}

const FAULTS: { type: FaultType; label: string }[] = [
  { type: 'ORPHAN_NODE', label: 'Orphan node' },
  { type: 'BROKEN_PREV_LINK', label: 'Broken prev link' },
  { type: 'INVALID_ACTIVE_TAB', label: 'Invalid active tab' },
];

export default function ConsistencyPanel({
  invariants,
  onRepair,
  onInjectFault,
}: ConsistencyPanelProps) {
  const failed = invariants.filter((item) => !item.passed);
  const failedKey = failed.map((item) => item.id).join(',');
  const prevFailedKeyRef = useRef<string>(failedKey);
  const [shakeTick, setShakeTick] = useState(0);

  useEffect(() => {
    if (failed.length > 0 && failedKey !== prevFailedKeyRef.current) {
      setShakeTick((tick) => tick + 1);
    }
    prevFailedKeyRef.current = failedKey;
  }, [failed.length, failedKey]);

  const isFaulted = failed.length > 0;

  return (
    <motion.section
      key={`consistency-card-${shakeTick}`}
      onMouseMove={handlePointerGlow}
      initial={isFaulted && shakeTick > 0 ? { x: 0 } : false}
      animate={
        isFaulted
          ? {
              x: [-5, 5, -4, 4, 0],
              boxShadow: '0 0 36px -8px rgba(251, 113, 133, 0.45)',
            }
          : {
              x: 0,
              boxShadow: '0 0 24px -14px rgba(52, 211, 153, 0.28)',
            }
      }
      transition={{
        x: { duration: 0.36, ease: 'easeInOut' },
        boxShadow: { duration: 0.25 },
      }}
      className={`theme-panel bento-glow overflow-hidden rounded-[var(--radius-lg)] border bg-surface-1 transition-colors ${
        isFaulted ? 'border-fail/55' : 'border-line'
      }`}
    >
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-3.5">
        <div className="flex items-center gap-2">
          <ShieldCheck
            size={15}
            className={!isFaulted ? 'text-pass' : 'text-fail'}
            aria-hidden="true"
          />
          <div>
            <h2 className="text-sm font-semibold text-ink-1">Consistency engine</h2>
            <p className="text-xs text-ink-3">
              Six invariants evaluated automatically after every action — including blocked and failed ones.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span
            className={`rounded-[var(--radius-sm)] border px-2 py-1 font-mono text-xs font-semibold tabular-nums ${
              !isFaulted
                ? 'border-pass/30 bg-pass/10 text-pass'
                : 'border-fail/30 bg-fail/10 text-fail'
            }`}
          >
            {invariants.length - failed.length}/{invariants.length} passing
          </span>
          <button
            type="button"
            onClick={onRepair}
            className="inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] border border-line bg-surface-2 px-2.5 py-1 text-xs font-medium text-ink-2 transition-colors hover:border-line-strong hover:text-ink-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          >
            <Wrench size={12} aria-hidden="true" />
            Repair state
          </button>
        </div>
      </header>

      <ul className="divide-y divide-line">
        {invariants.map((invariant) => (
          <li key={invariant.id} className="flex items-start gap-3 px-4 py-2.5">
            {invariant.passed ? (
              <CheckCircle2 size={14} className="mt-0.5 shrink-0 text-pass" aria-hidden="true" />
            ) : (
              <XCircle size={14} className="mt-0.5 shrink-0 text-fail" aria-hidden="true" />
            )}
            <div className="min-w-0">
              <p className="flex flex-wrap items-center gap-2 text-xs font-medium text-ink-1">
                {invariant.title}
                <span className="font-mono text-[10px] uppercase tracking-wide text-ink-3">
                  {invariant.id}
                </span>
              </p>
              <p className={`mt-0.5 text-xs ${invariant.passed ? 'text-ink-3' : 'text-fail'}`}>
                {invariant.detail}
              </p>
            </div>
          </li>
        ))}
      </ul>

      <div className="border-t border-line bg-well px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-wider text-ink-3">
            <FlaskConical size={12} className="text-fail" aria-hidden="true" />
            Demo fault injection
          </p>
          <div className="flex flex-wrap gap-1.5">
            {FAULTS.map((fault) => (
              <button
                key={fault.type}
                type="button"
                onClick={() => onInjectFault(fault.type)}
                className="rounded-[var(--radius-sm)] border border-fail/30 bg-fail/10 px-2.5 py-1 text-xs font-medium text-fail transition-colors hover:bg-fail/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              >
                {fault.label}
              </button>
            ))}
          </div>
        </div>
        <p className="mt-2 text-xs text-ink-3">
          Injection deliberately corrupts the chain so the checker reports a live FAIL. Repair rebuilds the pointers,
          drops orphans and restores a single acyclic head → tail list.
        </p>
      </div>
    </motion.section>
  );
}
