import { useState } from 'react';
import { GitBranch, Layers, ListOrdered } from 'lucide-react';
import type { EngineState } from '../../types/engine';
import { currentPage, historyChain, tabLabel } from '../../engine/engine';

interface StatePanelProps {
  state: EngineState;
}

const CHIP = 'rounded-md border border-white/10 bg-white/[0.03] px-2 py-1 text-[10px] text-slate-400';

export default function StatePanel({ state }: StatePanelProps) {
  const [raw, setRaw] = useState(false);
  const activeTab = state.tabs.find((tab) => tab.id === state.activeTabId);
  const activeChain = activeTab ? historyChain(activeTab.history) : [];
  const nodeCount = state.tabs.reduce((total, tab) => total + Object.keys(tab.history.nodes).length, 0);
  const currentId = activeTab?.history.currentId ?? null;

  return (
    <section className="overflow-hidden rounded-xl border border-white/10 bg-[#0e1117]">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-white/5 px-4 py-3">
        <div className="flex items-center gap-2">
          <Layers size={15} className="text-sky-300" />
          <div>
            <h2 className="text-sm font-semibold text-slate-100">State inspector</h2>
            <p className="text-[11px] text-slate-500">
              Normalized node map with head / tail / current cursors and MRU order.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setRaw((value) => !value)}
          className="rounded-md border border-white/10 bg-white/[0.03] px-2 py-1 text-[10px] font-medium text-slate-300 transition-colors hover:border-white/20 hover:text-white"
        >
          {raw ? 'Hide raw state' : 'Show raw state'}
        </button>
      </header>

      <div className="grid gap-4 p-4 lg:grid-cols-3">
        <div className="flex flex-col gap-3 lg:col-span-2">
          <div className="flex flex-wrap gap-1.5">
            <span className={CHIP}>{state.tabs.length} tab(s)</span>
            <span className={CHIP}>{nodeCount} history node(s)</span>
            <span className={CHIP}>{state.actionLog.length} log record(s)</span>
            <span className={CHIP}>next tab id: {state.nextIds.tab}</span>
            <span className={CHIP}>next node id: {state.nextIds.node}</span>
          </div>

          <div className="rounded-lg border border-white/10 bg-[#0b0e14] p-3">
            <p className="mb-2 flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-slate-500">
              <GitBranch size={11} /> {activeTab ? tabLabel(activeTab.id) : 'Active tab'} chain
            </p>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="rounded border border-sky-400/25 bg-sky-400/10 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-sky-300">
                head
              </span>
              {activeChain.map((node) => (
                <span key={node.id} className="flex items-center gap-1.5">
                  <span
                    title={node.url}
                    className={`max-w-[180px] truncate rounded-md border px-2 py-1 text-[10px] ${
                      node.id === currentId
                        ? 'border-sky-400/60 bg-sky-400/15 text-sky-100'
                        : 'border-white/10 bg-white/[0.03] text-slate-300'
                    }`}
                  >
                    <span className="mr-1 font-mono text-[9px] text-slate-500">
                      {node.id.replace('node_', '#')}
                    </span>
                    {node.title}
                  </span>
                  <span className="text-slate-600">→</span>
                </span>
              ))}
              <span className="rounded border border-white/10 bg-white/[0.03] px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-slate-400">
                tail
              </span>
            </div>
            <p className="mt-2 font-mono text-[9px] text-slate-600">
              currentId = {currentId ?? 'null'}
            </p>
          </div>

          <div className="rounded-lg border border-white/10 bg-[#0b0e14] p-3">
            <p className="mb-2 text-[10px] uppercase tracking-wider text-slate-500">
              Independence across tabs
            </p>
            <ul className="space-y-1.5">
              {state.tabs.map((tab) => {
                const chain = historyChain(tab.history);
                const page = currentPage(tab);
                return (
                  <li key={tab.id} className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[10px]">
                    <span
                      className={`rounded px-1.5 py-0.5 font-medium ${
                        tab.id === state.activeTabId
                          ? 'bg-sky-400/15 text-sky-200'
                          : 'bg-white/[0.04] text-slate-400'
                      }`}
                    >
                      {tabLabel(tab.id)}
                    </span>
                    <span className="truncate text-slate-400">
                      {chain.map((node) => node.title).join(' → ') || 'empty'}
                    </span>
                    <span className="ml-auto font-mono text-[9px] text-slate-600">
                      current: {page?.title ?? 'null'}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <div className="rounded-lg border border-white/10 bg-[#0b0e14] p-3">
            <p className="mb-2 flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-slate-500">
              <ListOrdered size={11} /> MRU order
            </p>
            <ol className="space-y-1">
              {state.mruOrder.map((tabId, index) => (
                <li
                  key={`${tabId}-${index}`}
                  className={`flex items-center justify-between rounded-md border px-2 py-1 text-[10px] ${
                    tabId === state.activeTabId
                      ? 'border-emerald-400/25 bg-emerald-400/10 text-emerald-200'
                      : 'border-white/10 bg-white/[0.03] text-slate-300'
                  }`}
                >
                  <span>{tabLabel(tabId)}</span>
                  <span className="font-mono text-[9px] text-slate-500">#{index + 1}</span>
                </li>
              ))}
            </ol>
            <p className="mt-2 text-[10px] text-slate-500">
              MRU cycle: NEXT goes one step older, PREV goes to the least recently used tab.
            </p>
          </div>

          <div className="rounded-lg border border-white/10 bg-[#0b0e14] p-3">
            <p className="mb-2 text-[10px] uppercase tracking-wider text-slate-500">Counters</p>
            <dl className="grid grid-cols-2 gap-2 text-[10px]">
              <div>
                <dt className="text-slate-500">Action seq</dt>
                <dd className="font-mono text-slate-200">{state.seqCounter}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Active tab</dt>
                <dd className="font-mono text-slate-200">{tabLabel(state.activeTabId)}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Next tab id</dt>
                <dd className="font-mono text-slate-200">tab_{state.nextIds.tab}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Next node id</dt>
                <dd className="font-mono text-slate-200">node_{state.nextIds.node}</dd>
              </div>
            </dl>
          </div>
        </div>
      </div>

      {raw && (
        <div className="border-t border-white/5 bg-[#090c12] p-4">
          <p className="mb-2 text-[10px] uppercase tracking-wider text-slate-500">
            Raw state · last three log records
          </p>
          <pre className="max-h-[320px] overflow-auto rounded-lg border border-white/5 bg-[#06080c] p-3 font-mono text-[10px] leading-relaxed text-slate-300 bhtce-scroll">
            {JSON.stringify({ ...state, actionLog: state.actionLog.slice(-3) }, null, 2)}
          </pre>
        </div>
      )}
    </section>
  );
}
