import { ArrowUpRight, Play } from 'lucide-react';
import type { PresetId } from '../../content/landing';
import { GUIDED_PRESETS } from '../../content/landing';
import { handlePointerGlow } from '../../lib/usePointerGlow';

interface GuidedPresetsProps {
  onSelectPreset: (presetId: PresetId) => void;
}

export default function GuidedPresets({ onSelectPreset }: GuidedPresetsProps) {
  return (
    <section
      id="presets"
      className="mx-auto w-full max-w-[1160px] border-t border-line px-4 py-16 sm:px-6 md:py-24"
    >
      <div className="mb-10 flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div className="max-w-2xl">
          <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-cursor">
            GUIDED PRESET SCENARIOS
          </p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight text-ink-1 sm:text-[28px]">
            Open the studio pre-loaded with live state
          </h2>
          <p className="mt-3 text-[15px] leading-relaxed text-ink-2">
            Jump straight into a concrete execution trace without typing commands from scratch.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {GUIDED_PRESETS.map((preset) => (
          <div
            key={preset.id}
            onMouseMove={handlePointerGlow}
            className="theme-panel bento-glow flex flex-col justify-between rounded-[var(--radius-lg)] border border-line bg-surface-1 p-6"
          >
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="rounded-full border border-line-strong bg-surface-2 px-2.5 py-0.5 font-mono text-xs text-ink-2">
                  {preset.badge}
                </span>
              </div>

              <h3 className="mt-4 text-[17px] font-medium tracking-tight text-ink-1">
                {preset.title}
              </h3>
              <p className="mt-2 text-[14px] leading-relaxed text-ink-2">
                {preset.description}
              </p>

              <div className="mt-4 rounded-[var(--radius-md)] border border-line bg-well p-3">
                <ul className="space-y-1 font-mono text-xs text-ink-3">
                  {preset.commandsPreview.map((cmd) => (
                    <li key={cmd} className="truncate">
                      <span className="mr-2 text-filament">$</span>
                      {cmd}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onSelectPreset(preset.id)}
              className="mt-6 inline-flex w-full items-center justify-between rounded-[var(--radius-md)] border border-line-strong bg-surface-2 px-4 py-2.5 text-sm font-medium text-ink-1 transition-colors hover:border-filament hover:bg-surface-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            >
              <span className="inline-flex items-center gap-2">
                <Play size={13} className="text-filament" aria-hidden="true" />
                Load {preset.title}
              </span>
              <ArrowUpRight size={15} className="text-ink-3" aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>
    </section>
  );
}
