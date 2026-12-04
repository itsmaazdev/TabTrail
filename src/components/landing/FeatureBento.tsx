import { useState } from 'react';
import { Check, GitBranch, ShieldCheck, Shuffle } from 'lucide-react';
import { ARCHITECTURE_DETAILS, BENTO_FEATURES } from '../../content/landing';

const FEATURE_ICONS = {
  'dll-history': GitBranch,
  'cycle-orders': Shuffle,
  'invariant-checks': ShieldCheck,
} as const;

function MiniDiagram({ featureId }: { featureId: string }) {
  if (featureId === 'dll-history') {
    return (
      <div className="mt-6 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-4">
        <p className="mb-3 font-editorial-mono text-[11px] text-[var(--text-muted)]">
          O(1) pointer cursors · forward pruning
        </p>
        <div className="flex items-center gap-2 overflow-x-auto text-xs">
          <span className="rounded-lg bg-[var(--accent-plum)] px-2.5 py-1 font-editorial-mono text-[11px] font-medium text-white">
            head
          </span>
          <span className="text-[var(--text-muted)]">⇄</span>
          <span className="rounded-lg bg-[#E59224] px-2.5 py-1 font-editorial-mono text-[11px] font-semibold text-white">
            current
          </span>
          <span className="text-[var(--text-muted)]">⇄</span>
          <span className="rounded-lg border border-dashed border-[#E59224] bg-[var(--bg-surface)] px-2.5 py-1 font-editorial-mono text-[11px] text-[#B45309]">
            fwd (pruned)
          </span>
        </div>
      </div>
    );
  }

  if (featureId === 'cycle-orders') {
    return (
      <div className="mt-6 grid grid-cols-1 gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-4 sm:grid-cols-2">
        <div>
          <p className="font-editorial-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
            Linear Strip
          </p>
          <p className="mt-1 font-editorial-mono text-xs text-[var(--text-primary)]">
            Tab 1 → Tab 2 → Tab 3
          </p>
        </div>
        <div>
          <p className="font-editorial-mono text-[10px] uppercase tracking-wider text-[var(--text-plum)]">
            MRU Queue
          </p>
          <p className="mt-1 font-editorial-mono text-xs font-semibold text-[var(--text-plum)]">
            #1 Tab 1 → #2 Tab 3 → #3 Tab 2
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-4">
      <div className="flex items-center gap-2 font-editorial-mono text-xs text-[var(--text-primary)]">
        <span className="rounded bg-[var(--bg-pill-lavender)] px-2 py-0.5 text-[var(--text-plum)]">
          seq 1…n
        </span>
        <span>→</span>
        <span>runConsistencyChecks()</span>
      </div>
      <span className="rounded-full bg-[var(--bg-pill-mint)] px-3 py-1 text-[11px] font-semibold text-[var(--text-mint)]">
        ✓ 6/6 Verified
      </span>
    </div>
  );
}

export default function FeatureBento() {
  const [selectedId, setSelectedId] = useState<string>(BENTO_FEATURES[0]?.id ?? 'dll-history');
  const activeFeature =
    BENTO_FEATURES.find((feature) => feature.id === selectedId) ?? BENTO_FEATURES[0];
  const detail = ARCHITECTURE_DETAILS[activeFeature.id];
  const ActiveIcon =
    FEATURE_ICONS[activeFeature.id as keyof typeof FEATURE_ICONS] ?? GitBranch;

  return (
    <section
      id="features"
      aria-labelledby="architecture-heading"
      className="mx-auto w-full max-w-6xl border-t border-[var(--border-subtle)] px-6 py-16 md:py-24"
    >
      <div className="max-w-2xl">
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--text-plum)]">
          THE ENGINE
        </p>
        <h2
          id="architecture-heading"
          className="mt-3 font-editorial text-3xl font-bold leading-[1.15] text-[var(--text-primary)] sm:text-4xl"
        >
          Three primitives. Zero hidden state.
        </h2>
        <p className="mt-3 text-base leading-[1.65] text-[var(--text-secondary)]">
          Every navigation operation executes against a pure reducer, logs a monotonic action record, and proves structural integrity before the UI updates.
        </p>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
        {/* Left: Selectable Numbered Tabs */}
        <div role="tablist" aria-label="Engine architecture primitives" className="space-y-3 lg:col-span-5">
          {BENTO_FEATURES.map((feature, index) => {
            const isSelected = feature.id === activeFeature.id;
            const stepNum = String(index + 1).padStart(2, '0');
            return (
              <button
                key={feature.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setSelectedId(feature.id)}
                className={`flex w-full items-start gap-4 rounded-2xl border p-4 text-left transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${
                  isSelected
                    ? 'border-[var(--accent-plum)]/40 bg-[var(--bg-surface)] shadow-sm'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]/60 hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface)]'
                }`}
              >
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-editorial-mono text-xs font-semibold ${
                    isSelected
                      ? 'bg-[var(--accent-plum)] text-white'
                      : 'bg-[var(--bg-pill-lavender)] text-[var(--text-plum)]'
                  }`}
                >
                  {stepNum}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-editorial-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                    {feature.eyebrow}
                  </span>
                  <span className="mt-0.5 block font-editorial text-lg font-bold text-[var(--text-primary)]">
                    {feature.title}
                  </span>
                </span>
              </button>
            );
          })}
        </div>

        {/* Right: White Editorial Detail Card */}
        <div
          role="tabpanel"
          className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-7 shadow-xs lg:col-span-7"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="inline-flex items-center gap-2 rounded-full bg-[var(--bg-pill-lavender)] px-3 py-1 font-editorial-mono text-xs font-medium text-[var(--text-plum)]">
              {activeFeature.meta}
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--bg-pill-lavender)] text-[var(--text-plum)]">
              <ActiveIcon size={17} aria-hidden="true" />
            </span>
          </div>

          <h3 className="mt-5 font-editorial text-2xl font-bold text-[var(--text-primary)]">
            {activeFeature.title}
          </h3>
          <p className="mt-2.5 text-[15px] leading-[1.65] text-[var(--text-secondary)]">
            {activeFeature.summary}
          </p>

          {detail && (
            <ul className="mt-5 space-y-2.5 text-sm leading-relaxed text-[var(--text-secondary)]">
              {detail.bullets.map((bullet) => (
                <li key={bullet} className="flex items-start gap-2.5">
                  <Check
                    size={15}
                    className="mt-0.5 shrink-0 text-[var(--text-plum)]"
                    aria-hidden="true"
                  />
                  <span>{bullet}</span>
                </li>
              ))}
            </ul>
          )}

          <MiniDiagram featureId={activeFeature.id} />
        </div>
      </div>
    </section>
  );
}
