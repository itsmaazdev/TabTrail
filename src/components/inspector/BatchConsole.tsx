import { useState } from 'react';
import { AlertTriangle, Play, RotateCcw, Terminal } from 'lucide-react';
import type { ScriptRunOutcome } from '../../engine/contract';
import { EXAMPLE_SCRIPT } from '../../engine/scriptRunner';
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
    <section className="flex flex-col bg-[var(--bg-surface)]">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] px-4 py-3.5">
        <div className="flex items-center gap-2.5">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--bg-pill-lavender)] text-[var(--text-plum)]">
            <Terminal size={14} aria-hidden="true" />
          </span>
          <div>
            <h2 className="font-editorial text-base font-bold text-[var(--text-primary)]">
              Batch Script
            </h2>
            <p className="text-[11px] text-[var(--text-muted)]">
              One command per line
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
            className="inline-flex items-center gap-1 rounded-full border border-fail/30 bg-fail/10 px-2.5 py-1 text-[11px] font-medium text-fail transition-colors hover:bg-fail/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          >
            <AlertTriangle size={11} aria-hidden="true" />
            Test Invalid URL
          </button>
          <button
            type="button"
            onClick={() => {
              setScript(EXAMPLE_SCRIPT);
              setResult(null);
            }}
            className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          >
            <RotateCcw size={11} aria-hidden="true" />
            Example
          </button>
          <button
            type="button"
            onClick={() => setResult(onRun(script))}
            className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-plum)] px-3 py-1 text-[11px] font-semibold text-white transition-colors hover:bg-[var(--accent-plum-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          >
            <Play size={11} aria-hidden="true" />
            Run script
          </button>
        </div>
      </header>

      <div className="grid gap-4 p-4">
        <div>
          <label
            htmlFor="batch-script"
            className="mb-1.5 block font-editorial-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]"
          >
            Script
          </label>
          <textarea
            id="batch-script"
            value={script}
            onChange={(event) => setScript(event.target.value)}
            rows={9}
            spellCheck={false}
            className="bhtce-scroll w-full resize-y rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-3 font-editorial-mono text-xs leading-relaxed text-[var(--text-primary)] outline-none transition-colors focus:border-[var(--accent-plum)]"
          />
          <p className="mt-2 font-editorial-mono text-[10px] leading-relaxed text-[var(--text-muted)]">
            VISIT url · BACK · FORWARD · NEW_TAB [url] · SWITCH 1|tab_1 · CLOSE [1|tab_1] ·
            CYCLE_NEXT [LINEAR|MRU] · CYCLE_PREV [LINEAR|MRU]
          </p>
        </div>

        <div>
          <p className="mb-1.5 flex items-center justify-between font-editorial-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            <span>Execution trace</span>
            {result && (
              <span className="normal-case tracking-normal text-[var(--text-muted)] tabular-nums">
                {succeeded}/{result.lines.length} succeeded
              </span>
            )}
          </p>
          {result ? (
            <div className="bhtce-scroll max-h-[240px] space-y-1.5 overflow-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-2">
              {result.lines.length === 0 && (
                <p className="px-2 py-6 text-center text-xs text-[var(--text-muted)]">
                  The script had no executable lines.
                </p>
              )}
              {result.lines.map((line) => (
                <div
                  key={`${line.lineNumber}-${line.input}`}
                  className="flex items-start gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5"
                >
                  <span className="w-6 shrink-0 pt-0.5 font-editorial-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                    {line.lineNumber}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-editorial-mono text-xs text-[var(--text-primary)]">
                      {line.input}
                    </p>
                    <p
                      className={`text-[11px] ${
                        line.status === 'OK'
                          ? 'text-[var(--text-muted)]'
                          : line.status === 'SYNTAX_ERROR'
                            ? 'text-fail'
                            : 'text-[var(--studio-now-text)]'
                      }`}
                    >
                      {line.message}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full border px-2 py-0.5 font-editorial-mono text-[10px] font-semibold ${
                      line.status === 'SYNTAX_ERROR' ? SYNTAX_TONE : STATUS_TONES[line.status]
                    }`}
                  >
                    {line.status === 'SYNTAX_ERROR' ? 'SYNTAX' : line.status}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex h-[160px] items-center justify-center rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface-muted)] px-6 text-center text-xs text-[var(--text-muted)]">
              Run the script or click Test Invalid URL to replay commands through the engine.
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
