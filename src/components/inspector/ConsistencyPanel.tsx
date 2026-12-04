import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2, FlaskConical, ShieldCheck, Wrench, XCircle } from 'lucide-react';
import type { InvariantResult } from '../../types/engine';
import type { FaultType } from '../../engine/contract';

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
      initial={isFaulted && shakeTick > 0 ? { x: 0 } : false}
      animate={isFaulted ? { x: [-5, 5, -4, 4, 0] } : { x: 0 }}
      transition={{ x: { duration: 0.36, ease: 'easeInOut' } }}
      className="flex flex-col bg-[var(--bg-surface)]"
    >
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] px-4 py-3.5">
        <div className="flex items-center gap-2.5">
          <span
            className={`flex h-7 w-7 items-center justify-center rounded-lg ${
              !isFaulted
                ? 'bg-[var(--studio-mint-bg)] text-[var(--studio-mint-text)]'
                : 'bg-fail/10 text-fail'
            }`}
          >
            <ShieldCheck size={14} aria-hidden="true" />
          </span>
          <div>
            <h2 className="font-editorial text-base font-bold text-[var(--text-primary)]">
              Consistency Engine
            </h2>
            <p className="text-[11px] text-[var(--text-muted)]">
              Six invariants evaluated after every action
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <span
            className={`rounded-full border px-2.5 py-0.5 font-editorial-mono text-[11px] font-semibold tabular-nums ${
              !isFaulted
                ? 'border-[var(--studio-mint-border)] bg-[var(--studio-mint-bg)] text-[var(--studio-mint-text)]'
                : 'border-fail/30 bg-fail/10 text-fail'
            }`}
          >
            {invariants.length - failed.length}/{invariants.length} passing
          </span>
          <button
            type="button"
            onClick={onRepair}
            className="inline-flex items-center gap-1 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-plum)] transition-colors hover:bg-[var(--bg-pill-lavender)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          >
            <Wrench size={11} aria-hidden="true" />
            Repair state
          </button>
        </div>
      </header>

      <ul className="divide-y divide-[var(--border-subtle)]">
        {invariants.map((invariant) => (
          <li key={invariant.id} className="flex items-start gap-2.5 px-4 py-3">
            {invariant.passed ? (
              <CheckCircle2
                size={14}
                className="mt-0.5 shrink-0 text-[var(--studio-mint-text)]"
                aria-hidden="true"
              />
            ) : (
              <XCircle size={14} className="mt-0.5 shrink-0 text-fail" aria-hidden="true" />
            )}
            <div className="min-w-0">
              <p className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
                <span>{invariant.title}</span>
                <span className="rounded bg-[var(--bg-pill-lavender)] px-1.5 py-0.5 font-editorial-mono text-[10px] font-medium uppercase tracking-wide text-[var(--text-plum)]">
                  {invariant.id}
                </span>
              </p>
              <p
                className={`mt-0.5 text-[11px] leading-relaxed ${
                  invariant.passed ? 'text-[var(--text-muted)]' : 'text-fail'
                }`}
              >
                {invariant.detail}
              </p>
            </div>
          </li>
        ))}
      </ul>

      <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-4 py-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="flex items-center gap-1.5 font-editorial-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            <FlaskConical size={12} className="text-fail" aria-hidden="true" />
            Demo fault injection
          </p>
          <div className="flex flex-wrap gap-1.5">
            {FAULTS.map((fault) => (
              <button
                key={fault.type}
                type="button"
                onClick={() => onInjectFault(fault.type)}
                className="rounded-full border border-fail/30 bg-fail/10 px-2.5 py-1 text-[11px] font-medium text-fail transition-colors hover:bg-fail/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              >
                {fault.label}
              </button>
            ))}
          </div>
        </div>
        <p className="mt-2 text-[11px] leading-relaxed text-[var(--text-muted)]">
          Injection deliberately corrupts the chain so the checker reports a live FAIL. Repair rebuilds the pointers,
          drops orphans, and restores a single acyclic head → tail list.
        </p>
      </div>
    </motion.section>
  );
}
