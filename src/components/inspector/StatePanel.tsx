import { useState } from 'react';
import { GitBranch, Layers, ListOrdered } from 'lucide-react';
import type { EngineState } from '../../types/engine';
import { currentPage, historyChain, tabLabel } from '../../engine/engine';

interface StatePanelProps {
  state: EngineState;
}

const CHIP =
  'rounded-full bg-[var(--bg-pill-lavender)] px-2.5 py-0.5 font-editorial-mono text-[11px] text-[var(--text-plum)] tabular-nums';

export default function StatePanel({ state }: StatePanelProps) {
  const [raw, setRaw] = useState(false);
  const activeTab = state.tabs.find((tab) => tab.id === state.activeTabId);
  const activeChain = activeTab ? historyChain(activeTab.history) : [];
  const nodeCount = state.tabs.reduce((total, tab) => total + Object.keys(tab.history.nodes).length, 0);
  const currentId = activeTab?.history.currentId ?? null;

  return (
    <section className="flex flex-col bg-[var(--bg-surface)]">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] px-4 py-3.5">
        <div className="flex items-center gap-2.5">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--bg-pill-lavender)] text-[var(--text-plum)]">
            <Layers size={14} aria-hidden="true" />
          </span>
          <div>
            <h2 className="font-editorial text-base font-bold text-[var(--text-primary)]">
              State Inspector
            </h2>
            <p className="text-[11px] text-[var(--text-muted)]">
              Normalized node map &amp; MRU order
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setRaw((value) => !value)}
          className="rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1 text-[11px] font-medium text-[var(--text-plum)] transition-colors hover:bg-[var(--bg-pill-lavender)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          {raw ? 'Hide raw state' : 'Show raw state'}
        </button>
      </header>

      <div className="grid gap-3.5 p-4">
        <div className="flex flex-wrap gap-1.5">
          <span className={CHIP}>{state.tabs.length} tab(s)</span>
          <span className={CHIP}>{nodeCount} history node(s)</span>
          <span className={CHIP}>{state.actionLog.length} log record(s)</span>
          <span className={CHIP}>next tab: {state.nextIds.tab}</span>
          <span className={CHIP}>next node: {state.nextIds.node}</span>
        </div>

        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-3">
          <p className="mb-2 flex items-center gap-1.5 font-editorial-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            <GitBranch size={12} className="text-[var(--text-plum)]" aria-hidden="true" />
            {activeTab ? tabLabel(activeTab.id) : 'Active tab'} chain
          </p>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-full bg-[var(--bg-pill-lavender)] px-2 py-0.5 font-editorial-mono text-[10px] font-semibold uppercase tracking-wide text-[var(--text-plum)]">
              head
            </span>
            {activeChain.map((node) => (
              <span key={node.id} className="flex items-center gap-1.5">
                <span
                  title={node.url}
                  className={`max-w-[160px] truncate rounded-lg border px-2 py-1 text-xs ${
                    node.id === currentId
                      ? 'border-[var(--studio-now-border)] bg-[var(--studio-now-bg)] font-medium text-[var(--text-primary)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                  }`}
                >
                  <span className="mr-1 font-editorial-mono text-[10px] text-[var(--text-muted)]">
                    {node.id.replace('node_', '#')}
                  </span>
                  {node.title}
                </span>
                <span className="text-[var(--text-muted)]">→</span>
              </span>
            ))}
            <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 font-editorial-mono text-[10px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
              tail
            </span>
          </div>
          <p className="mt-2 font-editorial-mono text-[11px] text-[var(--text-muted)]">
            currentId = <strong className="text-[var(--studio-now-text)]">{currentId ?? 'null'}</strong>
          </p>
        </div>

        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-3">
          <p className="mb-2 font-editorial-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Independence across tabs
          </p>
          <ul className="space-y-1.5">
            {state.tabs.map((tab) => {
              const chain = historyChain(tab.history);
              const page = currentPage(tab);
              return (
                <li key={tab.id} className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                      tab.id === state.activeTabId
                        ? 'bg-[var(--bg-pill-lavender)] text-[var(--text-plum)]'
                        : 'bg-[var(--bg-surface)] text-[var(--text-muted)]'
                    }`}
                  >
                    {tabLabel(tab.id)}
                  </span>
                  <span className="truncate text-[var(--text-secondary)]">
                    {chain.map((node) => node.title).join(' → ') || 'empty'}
                  </span>
                  <span className="ml-auto font-editorial-mono text-[10px] text-[var(--text-muted)]">
                    now: {page?.title ?? 'null'}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-3">
            <p className="mb-2 flex items-center gap-1.5 font-editorial-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              <ListOrdered size={12} className="text-[var(--studio-now-text)]" aria-hidden="true" />
              MRU order
            </p>
            <ol className="space-y-1">
              {state.mruOrder.map((tabId, index) => (
                <li
                  key={`${tabId}-${index}`}
                  className={`flex items-center justify-between rounded-lg border px-2 py-1 text-xs ${
                    tabId === state.activeTabId
                      ? 'border-[var(--studio-now-border)]/50 bg-[var(--studio-now-bg)] text-[var(--text-primary)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                  }`}
                >
                  <span>{tabLabel(tabId)}</span>
                  <span className="font-editorial-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                    #{index + 1}
                  </span>
                </li>
              ))}
            </ol>
          </div>

          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-3">
            <p className="mb-2 font-editorial-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Counters
            </p>
            <dl className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <dt className="text-[11px] text-[var(--text-muted)]">Action seq</dt>
                <dd className="font-editorial-mono font-semibold text-[var(--text-primary)] tabular-nums">
                  {state.seqCounter}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-[var(--text-muted)]">Active tab</dt>
                <dd className="font-editorial-mono font-semibold text-[var(--text-primary)]">
                  {tabLabel(state.activeTabId)}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-[var(--text-muted)]">Next tab</dt>
                <dd className="font-editorial-mono text-[var(--text-secondary)]">
                  tab_{state.nextIds.tab}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-[var(--text-muted)]">Next node</dt>
                <dd className="font-editorial-mono text-[var(--text-secondary)]">
                  node_{state.nextIds.node}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </div>

      {raw && (
        <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-4">
          <p className="mb-2 font-editorial-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Raw state · last three log records
          </p>
          <pre className="bhtce-scroll max-h-[300px] overflow-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 font-editorial-mono text-[11px] leading-relaxed text-[var(--text-secondary)]">
            {JSON.stringify({ ...state, actionLog: state.actionLog.slice(-3) }, null, 2)}
          </pre>
        </div>
      )}
    </section>
  );
}
