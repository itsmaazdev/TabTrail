import { ArrowUpRight, Play } from 'lucide-react';
import type { PresetBadgeTone, PresetId } from '../../content/landing';
import { GUIDED_PRESETS } from '../../content/landing';

interface GuidedPresetsProps {
  onSelectPreset: (presetId: PresetId) => void;
}

const BADGE_TONE_STYLES: Record<PresetBadgeTone, { pill: string; dot: string }> = {
  pass: {
    pill: 'bg-[var(--bg-pill-lavender)] text-[var(--text-plum)]',
    dot: 'bg-[var(--accent-plum)]',
  },
  info: {
    pill: 'bg-[var(--bg-pill-mint)] text-[var(--text-mint)]',
    dot: 'bg-[var(--text-mint)]',
  },
  fault: {
    pill: 'bg-[#E59224]/15 text-[#B45309]',
    dot: 'bg-[#E59224]',
  },
};

export default function GuidedPresets({ onSelectPreset }: GuidedPresetsProps) {
  return (
    <section
      id="presets"
      aria-labelledby="presets-heading"
      className="mx-auto w-full max-w-6xl border-t border-[var(--border-subtle)] px-6 py-16 md:py-24"
    >
      <div className="max-w-2xl">
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--text-plum)]">
          PRESETS
        </p>
        <h2
          id="presets-heading"
          className="mt-3 font-editorial text-3xl font-bold leading-[1.15] text-[var(--text-primary)] sm:text-4xl"
        >
          Open the studio pre-loaded with live state.
        </h2>
        <p className="mt-3 text-base leading-[1.65] text-[var(--text-secondary)]">
          Jump straight into a concrete execution trace without typing commands from scratch.
        </p>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-3">
        {GUIDED_PRESETS.map((preset) => {
          const badgeStyle = BADGE_TONE_STYLES[preset.badgeTone];
          return (
            <article
              key={preset.id}
              className="flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-xs transition-shadow hover:shadow-md"
            >
              <div>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-editorial-mono text-xs font-medium ${badgeStyle.pill}`}
                >
                  <span
                    aria-hidden="true"
                    className={`h-1.5 w-1.5 shrink-0 rounded-full ${badgeStyle.dot}`}
                  />
                  {preset.badge}
                </span>

                <h3 className="mt-4 font-editorial text-xl font-bold text-[var(--text-primary)]">
                  {preset.title}
                </h3>
                <p className="mt-2 text-sm leading-[1.65] text-[var(--text-secondary)]">
                  {preset.description}
                </p>

                <div className="mt-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-3.5">
                  <ul className="space-y-1 font-editorial-mono text-xs text-[var(--text-secondary)]">
                    {preset.commandsPreview.map((cmd) => (
                      <li key={cmd} className="truncate">
                        <span className="mr-2 select-none text-[var(--text-plum)]">$</span>
                        {cmd}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onSelectPreset(preset.id)}
                className="mt-6 inline-flex w-full items-center justify-between rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2.5 text-sm font-medium text-[var(--text-plum-deep)] transition-colors hover:border-[var(--accent-plum)]/40 hover:bg-[var(--bg-pill-lavender)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              >
                <span className="inline-flex items-center gap-2">
                  <Play size={13} className="text-[var(--text-plum)]" aria-hidden="true" />
                  Load {preset.title}
                </span>
                <ArrowUpRight size={15} className="text-[var(--text-muted)]" aria-hidden="true" />
              </button>
            </article>
          );
        })}
      </div>
    </section>
  );
}
