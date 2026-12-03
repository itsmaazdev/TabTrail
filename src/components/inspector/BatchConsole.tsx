import { useState } from 'react';
import { AlertTriangle, Play, RotateCcw, Terminal } from 'lucide-react';
import type { ScriptRunOutcome } from '../../engine/contract';
import { EXAMPLE_SCRIPT } from '../../engine/scriptRunner';
import { handlePointerGlow } from '../../lib/usePointerGlow';
import { STATUS_TONES } from './meta';

interface BatchConsoleProps {
  onRun: (script: string) => ScriptRunOutcome;
}

const INVALID_URL_DEMO_SCRIPT = `# Error-handling demo — malformed and unsupported URLs
VISIT http://
VISIT ftp://unsupported.example
VISIT not a valid url
`;

const SYNTAX_TONE = 'border-fail/35 bg-fail/10 text-fail';

export default function BatchConsole({ onRun }: BatchConsoleProps) {
  const [script, setScript] = useState(EXAMPLE_SCRIPT);
  const [result, setResult] = useState<ScriptRunOutcome | null>(null);

  const succeeded = result ? result.lines.filter((line) => line.status === 'OK').length : 0;

  return (
    <section
      onMouseMove={handlePointerGlow}
      className="theme-panel bento-glow overflow-hidden rounded-[var(--radius-lg)] border border-line bg-surface-1"
    >
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-3.5">
        <div className="flex items-center gap-2">
          <Terminal size={15} className="text-filament" aria-hidden="true" />
          <div>
            <h2 className="text-sm font-semibold text-ink-1">Batch command script</h2>
            <p className="text-xs text-ink-3">
              One action per line — invalid lines are reported and skipped.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setScript(INVALID_URL_DEMO_SCRIPT);
              setResult(onRun(INVALID_URL_DEMO_SCRIPT));
            }}
            className="inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] border border-fail/30 bg-fail/10 px-2.5 py-1 text-xs font-medium text-fail transition-colors hover:bg-fail/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          >
            <AlertTriangle size={12} aria-hidden="true" />
            Test Invalid URL
          </button>
          <button
            type="button"
            onClick={() => {
              setScript(EXAMPLE_SCRIPT);
              setResult(null);
            }}
            className="inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] border border-line bg-surface-2 px-2.5 py-1 text-xs font-medium text-ink-2 transition-colors hover:border-line-strong hover:text-ink-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          >
            <RotateCcw size={12} aria-hidden="true" />
            Example
          </button>
          <button
            type="button"
            onClick={() => setResult(onRun(script))}
            className="inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] border border-filament bg-filament px-2.5 py-1 text-xs font-semibold text-on-filament transition-colors hover:bg-filament-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          >
            <Play size={12} aria-hidden="true" />
            Run script
          </button>
        </div>
      </header>

      <div className="grid gap-4 p-4 lg:grid-cols-2 xl:grid-cols-1">
        <div>
          <label
            htmlFor="batch-script"
            className="mb-1.5 block text-[11px] font-medium uppercase tracking-wider text-ink-3"
          >
            Script
          </label>
          <textarea
            id="batch-script"
            value={script}
            onChange={(event) => setScript(event.target.value)}
            rows={10}
            spellCheck={false}
            className="bhtce-scroll w-full resize-y rounded-[var(--radius-md)] border border-line bg-well p-3 font-mono text-xs leading-relaxed text-ink-1 outline-none transition-colors focus:border-filament"
          />
          <p className="mt-2 font-mono text-[11px] leading-relaxed text-ink-3">
            VISIT url · BACK · FORWARD · NEW_TAB [url] · SWITCH 1|tab_1 · CLOSE [1|tab_1] ·
            CYCLE_NEXT [LINEAR|MRU] · CYCLE_PREV [LINEAR|MRU]
          </p>
        </div>

        <div>
          <p className="mb-1.5 flex items-center justify-between text-[11px] font-medium uppercase tracking-wider text-ink-3">
            <span>Execution trace</span>
            {result && (
              <span className="normal-case tracking-normal text-ink-3 tabular-nums">
                {succeeded}/{result.lines.length} succeeded
              </span>
            )}
          </p>
          {result ? (
            <div className="bhtce-scroll max-h-[240px] space-y-1.5 overflow-auto rounded-[var(--radius-md)] border border-line bg-well p-2">
              {result.lines.length === 0 && (
                <p className="px-2 py-6 text-center text-xs text-ink-3">
                  The script had no executable lines.
                </p>
              )}
              {result.lines.map((line) => (
                <div
                  key={`${line.lineNumber}-${line.input}`}
                  className="flex items-start gap-2 rounded-[var(--radius-sm)] border border-line bg-surface-2/60 px-2.5 py-1.5"
                >
                  <span className="w-6 shrink-0 pt-0.5 font-mono text-[11px] text-ink-3 tabular-nums">
                    {line.lineNumber}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-mono text-xs text-ink-1">{line.input}</p>
                    <p
                      className={`text-[11px] ${
                        line.status === 'OK'
                          ? 'text-ink-3'
                          : line.status === 'SYNTAX_ERROR'
                            ? 'text-fail'
                            : 'text-warn'
                      }`}
                    >
                      {line.message}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded border px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                      line.status === 'SYNTAX_ERROR' ? SYNTAX_TONE : STATUS_TONES[line.status]
                    }`}
                  >
                    {line.status === 'SYNTAX_ERROR' ? 'SYNTAX' : line.status}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex h-[200px] items-center justify-center rounded-[var(--radius-md)] border border-dashed border-line bg-well px-6 text-center text-xs text-ink-3">
              Run the script or click Test Invalid URL to replay commands through the engine.
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
