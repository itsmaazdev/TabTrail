import { GitBranch, ShieldCheck, Shuffle } from 'lucide-react';
import { BENTO_FEATURES } from '../../content/landing';
import { handlePointerGlow } from '../../lib/usePointerGlow';

const FEATURE_ICONS = {
  'dll-history': GitBranch,
  'cycle-orders': Shuffle,
  'invariant-checks': ShieldCheck,
} as const;

export default function FeatureBento() {
  return (
    <section id="features" className="mx-auto w-full max-w-[1160px] px-4 py-16 sm:px-6 md:py-24">
      <div className="mb-10 max-w-2xl">
        <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-filament">
          CORE ARCHITECTURE
        </p>
        <h2 className="mt-2 text-2xl font-semibold tracking-tight text-ink-1 sm:text-[28px]">
          Three primitives. Zero hidden state.
        </h2>
        <p className="mt-3 text-[15px] leading-relaxed text-ink-2">
          Every navigation operation executes against a pure reducer, logs a monotonic action record, and proves structural integrity before the UI updates.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {BENTO_FEATURES.map((feature) => {
          const Icon =
            FEATURE_ICONS[feature.id as keyof typeof FEATURE_ICONS] ?? GitBranch;

          return (
            <article
              key={feature.id}
              onMouseMove={handlePointerGlow}
              className="theme-panel bento-glow flex flex-col justify-between rounded-[var(--radius-lg)] border border-line bg-surface-1 p-6"
            >
              <div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[11px] font-medium uppercase tracking-[0.08em] text-ink-3">
                    {feature.eyebrow}
                  </span>
                  <span className="flex h-8 w-8 items-center justify-center rounded-[var(--radius-sm)] border border-line bg-surface-2 text-filament">
                    <Icon size={15} aria-hidden="true" />
                  </span>
                </div>

                <h3 className="mt-5 text-[17px] font-medium tracking-tight text-ink-1">
                  {feature.title}
                </h3>
                <p className="mt-2.5 text-[14px] leading-relaxed text-ink-2">
                  {feature.summary}
                </p>
              </div>

              <div className="mt-6 border-t border-line pt-4">
                <p className="font-mono text-xs text-ink-3">{feature.meta}</p>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
