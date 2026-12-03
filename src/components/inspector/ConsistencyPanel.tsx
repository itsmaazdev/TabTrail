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

  return (
    <section className="overflow-hidden rounded-xl border border-white/10 bg-[#0e1117]">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-white/5 px-4 py-3">
        <div className="flex items-center gap-2">
          <ShieldCheck size={15} className={failed.length === 0 ? 'text-emerald-300' : 'text-rose-300'} />
          <div>
            <h2 className="text-sm font-semibold text-slate-100">Consistency engine</h2>
            <p className="text-[11px] text-slate-500">
              Six invariants evaluated automatically after every action — including blocked and failed ones.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span
            className={`rounded-md border px-2 py-1 text-[10px] font-semibold ${
              failed.length === 0
                ? 'border-emerald-400/25 bg-emerald-400/10 text-emerald-300'
                : 'border-rose-400/25 bg-rose-400/10 text-rose-300'
            }`}
          >
            {invariants.length - failed.length}/{invariants.length} passing
          </span>
          <button
            type="button"
            onClick={onRepair}
            className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-white/[0.03] px-2 py-1 text-[10px] font-medium text-slate-300 transition-colors hover:border-white/20 hover:text-white"
          >
            <Wrench size={11} />
            Repair state
          </button>
        </div>
      </header>

      <ul className="divide-y divide-white/5">
        {invariants.map((invariant) => (
          <li key={invariant.id} className="flex items-start gap-3 px-4 py-2.5">
            {invariant.passed ? (
              <CheckCircle2 size={14} className="mt-0.5 shrink-0 text-emerald-400" />
            ) : (
              <XCircle size={14} className="mt-0.5 shrink-0 text-rose-400" />
            )}
            <div className="min-w-0">
              <p className="flex flex-wrap items-center gap-2 text-[11px] font-medium text-slate-200">
                {invariant.title}
                <span className="font-mono text-[9px] uppercase tracking-wide text-slate-600">{invariant.id}</span>
              </p>
              <p className={`mt-0.5 text-[11px] ${invariant.passed ? 'text-slate-500' : 'text-rose-300'}`}>
                {invariant.detail}
              </p>
            </div>
          </li>
        ))}
      </ul>

      <div className="border-t border-white/5 bg-[#0b0e14] px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="flex items-center gap-2 text-[10px] uppercase tracking-wider text-slate-500">
            <FlaskConical size={12} className="text-rose-300" />
            Demo fault injection
          </p>
          <div className="flex flex-wrap gap-1.5">
            {FAULTS.map((fault) => (
              <button
                key={fault.type}
                type="button"
                onClick={() => onInjectFault(fault.type)}
                className="rounded-md border border-rose-400/20 bg-rose-400/5 px-2 py-1 text-[10px] font-medium text-rose-300 transition-colors hover:border-rose-400/40 hover:bg-rose-400/10"
              >
                {fault.label}
              </button>
            ))}
          </div>
        </div>
        <p className="mt-2 text-[10px] text-slate-500">
          Injection deliberately corrupts the chain so the checker reports a live FAIL. Repair rebuilds the pointers,
          drops orphans and restores a single acyclic head → tail list.
        </p>
      </div>
    </section>
  );
}
