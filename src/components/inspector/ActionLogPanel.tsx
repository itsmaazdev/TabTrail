import { Activity } from 'lucide-react';
import type { ActionRecord } from '../../types/engine';
import { tabLabel } from '../../engine/engine';
import { ACTION_TONES, STATUS_TONES, formatClock } from './meta';

interface ActionLogPanelProps {
  records: ActionRecord[];
}

const PILL = 'inline-block rounded border px-1.5 py-0.5 text-[9px] font-semibold tracking-wide';

export default function ActionLogPanel({ records }: ActionLogPanelProps) {
  const visible = [...records].slice(-150).reverse();

  return (
    <section className="overflow-hidden rounded-xl border border-white/10 bg-[#0e1117]">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-white/5 px-4 py-3">
        <div className="flex items-center gap-2">
          <Activity size={15} className="text-sky-300" />
          <div>
            <h2 className="text-sm font-semibold text-slate-100">Action log</h2>
            <p className="text-[11px] text-slate-500">Append-only chronological trace · newest first</p>
          </div>
        </div>
        <span className="rounded-md border border-white/10 bg-white/[0.03] px-2 py-1 text-[10px] font-medium text-slate-400">
          {records.length} record{records.length === 1 ? '' : 's'}
        </span>
      </header>

      {records.length === 0 ? (
        <div className="px-4 py-10 text-center text-xs text-slate-500">
          No actions yet — visit a page, open a tab, or run the batch script.
        </div>
      ) : (
        <div className="max-h-[360px] overflow-auto bhtce-scroll">
          <table className="w-full border-collapse text-left text-[11px]">
            <thead className="sticky top-0 z-10 bg-[#0e1117] text-[9px] uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-3 py-2 font-medium">Seq</th>
                <th className="px-2 py-2 font-medium">Time</th>
                <th className="px-2 py-2 font-medium">Action</th>
                <th className="px-2 py-2 font-medium">Tab</th>
                <th className="px-2 py-2 font-medium">Status</th>
                <th className="px-2 py-2 font-medium">Detail</th>
                <th className="px-3 py-2 font-medium">Checks</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((record) => (
                <tr key={record.seq} className="border-t border-white/5 transition-colors hover:bg-white/[0.02]">
                  <td className="px-3 py-1.5 font-mono text-[10px] text-slate-500">{record.seq}</td>
                  <td className="px-2 py-1.5 font-mono text-[10px] whitespace-nowrap text-slate-500">
                    {formatClock(record.timestamp)}
                  </td>
                  <td className="px-2 py-1.5">
                    <span className={`${PILL} ${ACTION_TONES[record.actionType]}`}>{record.actionType}</span>
                  </td>
                  <td className="px-2 py-1.5 whitespace-nowrap text-slate-400">
                    {record.tabId ? tabLabel(record.tabId) : '—'}
                  </td>
                  <td className="px-2 py-1.5">
                    <span className={`${PILL} ${STATUS_TONES[record.status]}`}>{record.status}</span>
                  </td>
                  <td className="max-w-[320px] px-2 py-1.5 text-slate-300">
                    <span className="line-clamp-2" title={record.message}>
                      {record.message}
                    </span>
                    {record.truncatedCount > 0 && (
                      <span className="ml-1.5 whitespace-nowrap rounded bg-amber-400/10 px-1 py-0.5 text-[9px] text-amber-300">
                        −{record.truncatedCount} fwd
                      </span>
                    )}
                  </td>
                  <td className="px-3 py-1.5 whitespace-nowrap font-mono text-[10px]">
                    <span
                      className={record.invariantSummary.failed === 0 ? 'text-emerald-300' : 'text-rose-300'}
                      title={
                        record.invariantSummary.failed === 0
                          ? 'All invariants passed'
                          : `Failing: ${record.invariantSummary.failedIds.join(', ')}`
                      }
                    >
                      {record.invariantSummary.passed}/{record.invariantSummary.total}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {records.length > 150 && (
        <p className="border-t border-white/5 px-4 py-2 text-[10px] text-slate-500">
          Showing the latest 150 of {records.length} records.
        </p>
      )}
    </section>
  );
}
