import { ArrowLeft, ArrowRight, ChevronRight, Clock } from 'lucide-react';
import type { Tab } from '../../types/engine';
import { currentPage, historyChain, tabLabel } from '../../engine/engine';
import { formatClock } from '../inspector/meta';

interface PageViewProps {
  tab: Tab | undefined;
}

export default function PageView({ tab }: PageViewProps) {
  if (!tab) {
    return <div className="border-t border-white/5 bg-[#0f131a] px-4 py-10 text-center text-xs text-slate-500">No active tab.</div>;
  }

  const chain = historyChain(tab.history);
  const page = currentPage(tab);
  const index = page ? chain.findIndex((node) => node.id === page.id) : -1;
  const backCount = Math.max(index, 0);
  const forwardCount = index >= 0 ? chain.length - index - 1 : 0;
  const initial = (page?.title ?? 'N').slice(0, 1).toUpperCase();

  return (
    <div className="relative border-t border-white/5 bg-[#0f131a] px-4 py-4">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(100%_130%_at_12%_0%,rgba(56,189,248,0.08),transparent_58%)]" />
      <div className="relative flex flex-col gap-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-gradient-to-br from-sky-500/25 to-emerald-400/10 text-base font-semibold text-sky-200">
              {initial}
            </div>
            <div className="min-w-0">
              <p className="text-[10px] uppercase tracking-[0.22em] text-slate-500">
                {tabLabel(tab.id)} · current page
              </p>
              <h2 className="max-w-[680px] truncate text-base font-semibold text-slate-100">
                {page?.title ?? 'New Tab'}
              </h2>
              <p className="max-w-[680px] truncate text-[11px] text-slate-400">{page?.url ?? 'about:newtab'}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-slate-400">
            <span className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-white/[0.03] px-2 py-1">
              <ArrowLeft size={10} /> {backCount} back
            </span>
            <span className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-white/[0.03] px-2 py-1">
              {forwardCount} forward <ArrowRight size={10} />
            </span>
            <span className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-white/[0.03] px-2 py-1">
              {chain.length} entr{chain.length === 1 ? 'y' : 'ies'}
            </span>
            <span className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-white/[0.03] px-2 py-1">
              <Clock size={10} /> {page ? formatClock(page.visitedAt) : '—'}
            </span>
          </div>
        </div>

        <div>
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 text-[10px] uppercase tracking-wider text-slate-500">
            <span>History chain</span>
            <span className="normal-case tracking-normal text-slate-600">
              {forwardCount > 0
                ? `${forwardCount} forward entr${forwardCount === 1 ? 'y' : 'ies'} — the next visit drops them`
                : 'At the tail — Back is available, Forward is blocked'}
            </span>
          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 bhtce-scroll">
            {chain.map((node, nodeIndex) => {
              const isCurrent = page?.id === node.id;
              const isForward = index >= 0 && nodeIndex > index;
              return (
                <div key={node.id} className="flex shrink-0 items-center gap-1.5">
                  {nodeIndex > 0 && (
                    <ChevronRight size={11} className={isForward ? 'text-slate-700' : 'text-slate-600'} />
                  )}
                  <div
                    title={node.url}
                    className={`flex max-w-[190px] items-center gap-2 rounded-lg border px-2.5 py-1.5 transition-colors ${
                      isCurrent
                        ? 'border-sky-400/60 bg-sky-400/10 text-sky-100 shadow-[0_0_0_1px_rgba(56,189,248,0.25)]'
                        : isForward
                          ? 'border-dashed border-white/10 bg-transparent text-slate-500'
                          : 'border-white/10 bg-white/[0.03] text-slate-300'
                    }`}
                  >
                    <span className={`text-[9px] font-semibold ${isCurrent ? 'text-sky-300' : 'text-slate-600'}`}>
                      {String(nodeIndex + 1).padStart(2, '0')}
                    </span>
                    <span className="truncate text-[11px]">{node.title}</span>
                    {isCurrent && (
                      <span className="shrink-0 text-[8px] uppercase tracking-wider text-sky-300">now</span>
                    )}
                    {isForward && (
                      <span className="shrink-0 text-[8px] uppercase tracking-wider text-slate-600">fwd</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
