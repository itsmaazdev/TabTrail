import { useState } from 'react';
import { GitBranch, Layers, ListOrdered } from 'lucide-react';
import type { EngineState } from '../../types/engine';
import { currentPage, historyChain, tabLabel } from '../../engine/engine';
import { handlePointerGlow } from '../../lib/usePointerGlow';

interface StatePanelProps {
  state: EngineState;
}

const CHIP =
  'rounded-[var(--radius-sm)] border border-line bg-surface-2 px-2 py-1 text-xs text-ink-2 tabular-nums';

export default function StatePanel({ state }: StatePanelProps) {
  const [raw, setRaw] = useState(false);
  const activeTab = state.tabs.find((tab) => tab.id === state.activeTabId);
  const activeChain = activeTab ? historyChain(activeTab.history) : [];
  const nodeCount = state.tabs.reduce((total, tab) => total + Object.keys(tab.history.nodes).length, 0);
  const currentId = activeTab?.history.currentId ?? null;

  return (
    <section
      onMouseMove={handlePointerGlow}
      className="theme-panel bento-glow overflow-hidden rounded-[var(--radius-lg)] border border-line bg-surface-1"
    >
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-3.5">
        <div className="flex items-center gap-2">
          <Layers size={15} className="text-filament" aria-hidden="true" />
          <div>
            <h2 className="text-sm font-semibold text-ink-1">State inspector</h2>
            <p className="text-xs text-ink-3">
              Normalized node map with head / tail / current cursors and MRU order.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setRaw((value) => !value)}
          className="rounded-[var(--radius-sm)] border border-line bg-surface-2 px-2.5 py-1 text-xs font-medium text-ink-2 transition-colors hover:border-line-strong hover:text-ink-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          {raw ? 'Hide raw state' : 'Show raw state'}
        </button>
      </header>

      <div className="grid gap-4 p-4">
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap gap-1.5">
            <span className={CHIP}>{state.tabs.length} tab(s)</span>
            <span className={CHIP}>{nodeCount} history node(s)</span>
            <span className={CHIP}>{state.actionLog.length} log record(s)</span>
            <span className={CHIP}>next tab id: {state.nextIds.tab}</span>
            <span className={CHIP}>next node id: {state.nextIds.node}</span>
          </div>

          <div className="rounded-[var(--radius-md)] border border-line bg-well p-3">
            <p className="mb-2 flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-ink-3">
              <GitBranch size={12} className="text-filament" aria-hidden="true" />
              {activeTab ? tabLabel(activeTab.id) : 'Active tab'} chain
            </p>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="rounded border border-filament/30 bg-filament-quiet px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wide text-filament">
                head
              </span>
              {activeChain.map((node) => (
                <span key={node.id} className="flex items-center gap-1.5">
                  <span
                    title={node.url}
                    className={`max-w-[180px] truncate rounded-[var(--radius-sm)] border px-2 py-1 text-xs ${
                      node.id === currentId
                        ? 'border-cursor bg-cursor-quiet text-ink-1'
                        : 'border-line bg-surface-2 text-ink-2'
                    }`}
                  >
                    <span className="mr-1 font-mono text-[10px] text-ink-3">
                      {node.id.replace('node_', '#')}
                    </span>
                    {node.title}
                  </span>
                  <span className="text-ink-3">→</span>
                </span>
              ))}
              <span className="rounded border border-line bg-surface-2 px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wide text-ink-3">
                tail
              </span>
            </div>
            <p className="mt-2 font-mono text-xs text-ink-3">
              currentId = {currentId ?? 'null'}
            </p>
          </div>

          <div className="rounded-[var(--radius-md)] border border-line bg-well p-3">
            <p className="mb-2 text-[11px] font-medium uppercase tracking-wider text-ink-3">
              Independence across tabs
            </p>
            <ul className="space-y-1.5">
              {state.tabs.map((tab) => {
                const chain = historyChain(tab.history);
                const page = currentPage(tab);
                return (
                  <li key={tab.id} className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                    <span
                      className={`rounded px-1.5 py-0.5 font-medium ${
                        tab.id === state.activeTabId
                          ? 'bg-filament-quiet text-filament'
                          : 'bg-surface-2 text-ink-3'
                      }`}
                    >
                      {tabLabel(tab.id)}
                    </span>
                    <span className="truncate text-ink-2">
                      {chain.map((node) => node.title).join(' → ') || 'empty'}
                    </span>
                    <span className="ml-auto font-mono text-[11px] text-ink-3">
                      current: {page?.title ?? 'null'}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-[var(--radius-md)] border border-line bg-well p-3">
            <p className="mb-2 flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-ink-3">
              <ListOrdered size={12} className="text-cursor" aria-hidden="true" /> MRU order
            </p>
            <ol className="space-y-1">
              {state.mruOrder.map((tabId, index) => (
                <li
                  key={`${tabId}-${index}`}
                  className={`flex items-center justify-between rounded-[var(--radius-sm)] border px-2 py-1 text-xs ${
                    tabId === state.activeTabId
                      ? 'border-cursor/45 bg-cursor-quiet text-ink-1'
                      : 'border-line bg-surface-2 text-ink-2'
                  }`}
                >
                  <span>{tabLabel(tabId)}</span>
                  <span className="font-mono text-[11px] text-ink-3 tabular-nums">
                    #{index + 1}
                  </span>
                </li>
              ))}
            </ol>
            <p className="mt-2 text-xs text-ink-3">
              MRU cycle: NEXT goes one step older, PREV goes to the least recently used tab.
            </p>
          </div>

          <div className="rounded-[var(--radius-md)] border border-line bg-well p-3">
            <p className="mb-2 text-[11px] font-medium uppercase tracking-wider text-ink-3">
              Counters
            </p>
            <dl className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <dt className="text-ink-3">Action seq</dt>
                <dd className="font-mono text-ink-1 tabular-nums">{state.seqCounter}</dd>
              </div>
              <div>
                <dt className="text-ink-3">Active tab</dt>
                <dd className="font-mono text-ink-1">{tabLabel(state.activeTabId)}</dd>
              </div>
              <div>
                <dt className="text-ink-3">Next tab id</dt>
                <dd className="font-mono text-ink-1">tab_{state.nextIds.tab}</dd>
              </div>
              <div>
                <dt className="text-ink-3">Next node id</dt>
                <dd className="font-mono text-ink-1">node_{state.nextIds.node}</dd>
              </div>
            </dl>
          </div>
        </div>
      </div>

      {raw && (
        <div className="border-t border-line bg-well p-4">
          <p className="mb-2 text-[11px] font-medium uppercase tracking-wider text-ink-3">
            Raw state · last three log records
          </p>
          <pre className="bhtce-scroll max-h-[320px] overflow-auto rounded-[var(--radius-md)] border border-line bg-surface-1 p-3 font-mono text-xs leading-relaxed text-ink-2">
            {JSON.stringify({ ...state, actionLog: state.actionLog.slice(-3) }, null, 2)}
          </pre>
        </div>
      )}
    </section>
  );
}
