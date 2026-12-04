import { ArrowUpRight, Play } from 'lucide-react';
import type { PresetBadgeTone, PresetId } from '../../content/landing';
import { GUIDED_PRESETS } from '../../content/landing';
import { handlePointerGlow } from '../../lib/usePointerGlow';

interface GuidedPresetsProps {
  onSelectPreset: (presetId: PresetId) => void;
}

const BADGE_TONE_STYLES: Record<PresetBadgeTone, { pill: string; dot: string }> = {
  pass: {
    pill: 'border-pass/35 bg-pass/10 text-pass',
    dot: 'bg-pass',
  },
  info: {
    pill: 'border-cursor/35 bg-cursor-quiet text-cursor',
    dot: 'bg-cursor',
  },
  fault: {
    pill: 'border-fail/40 bg-fail/10 text-fail',
    dot: 'bg-fail',
  },
};

function tokenColorClass(token: string, prevToken?: string): string {
  if (token === 'VISIT' || token === 'NEW_TAB') return 'font-semibold text-[#2DD4BF]';
  if (token === 'BACK' || token === 'FORWARD') return 'font-semibold text-[#FBBF24]';
  if (token === 'INJECT_FAULT') return 'font-semibold text-[#FB7185]';
  if (token === 'SWITCH' || token === 'CYCLE_NEXT') return 'font-semibold text-[#818CF8]';
  if (prevToken === 'INJECT_FAULT') return 'text-[#FDA4AF]';
  if (token === '×' || token === '→' || prevToken === '×') return 'text-zinc-500';
  return 'text-zinc-200';
}

function renderTraceTokens(command: string) {
  const tokens = command.split(/\s+/);
  return tokens.map((token, idx) => (
    <span key={`${token}-${idx}`}>
      {idx > 0 && ' '}
      <span className={tokenColorClass(token, tokens[idx - 1])}>{token}</span>
    </span>
  ));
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
        {GUIDED_PRESETS.map((preset) => {
          const badgeStyle = BADGE_TONE_STYLES[preset.badgeTone];
          return (
            <div
              key={preset.id}
              onMouseMove={handlePointerGlow}
              className="theme-panel bento-glow flex flex-col justify-between rounded-[var(--radius-lg)] border border-line bg-surface-1 p-6"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-xs font-medium ${badgeStyle.pill}`}
                  >
                    <span
                      aria-hidden="true"
                      className={`h-1.5 w-1.5 shrink-0 rounded-full ${badgeStyle.dot}`}
                    />
                    {preset.badge}
                  </span>
                </div>

                <h3 className="mt-4 text-[17px] font-medium tracking-tight text-ink-1">
                  {preset.title}
                </h3>
                <p className="mt-2 text-[14px] leading-relaxed text-ink-2">
                  {preset.description}
                </p>

                <div className="mt-4 overflow-hidden rounded-[var(--radius-md)] border border-white/10 bg-[#0B0D12]">
                  <div className="flex items-center justify-between border-b border-white/10 bg-white/[0.03] px-3 py-1.5">
                    <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-zinc-400">
                      trace
                    </span>
                    <span className="font-mono text-[10px] text-zinc-500">
                      {preset.commandsPreview.length} steps
                    </span>
                  </div>
                  <ul className="space-y-1 p-3 font-mono text-xs leading-relaxed">
                    {preset.commandsPreview.map((cmd) => (
                      <li key={cmd} className="truncate">
                        <span className="mr-2 select-none text-zinc-500">$</span>
                        {renderTraceTokens(cmd)}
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
          );
        })}
      </div>
    </section>
  );
}
