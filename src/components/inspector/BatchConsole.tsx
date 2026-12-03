import { useState } from 'react';
import { Play, RotateCcw, Terminal } from 'lucide-react';
import type { ScriptRunOutcome } from '../../engine/contract';
import { EXAMPLE_SCRIPT } from '../../engine/scriptRunner';
import { STATUS_TONES } from './meta';

interface BatchConsoleProps {
  onRun: (script: string) => ScriptRunOutcome;
}

const SYNTAX_TONE = 'border-rose-400/25 bg-rose-400/10 text-rose-300';

export default function BatchConsole({ onRun }: BatchConsoleProps) {
  const [script, setScript] = useState(EXAMPLE_SCRIPT);
  const [result, setResult] = useState<ScriptRunOutcome | null>(null);

  const succeeded = result ? result.lines.filter((line) => line.status === 'OK').length : 0;

  return (
    <section className="overflow-hidden rounded-xl border border-white/10 bg-[#0e1117]">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-white/5 px-4 py-3">
        <div className="flex items-center gap-2">
          <Terminal size={15} className="text-sky-300" />
          <div>
            <h2 className="text-sm font-semibold text-slate-100">Batch command script</h2>
            <p className="text-[11px] text-slate-500">
              One action per line — invalid lines are reported and skipped.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setScript(EXAMPLE_SCRIPT);
              setResult(null);
            }}
            className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-white/[0.03] px-2 py-1 text-[10px] font-medium text-slate-300 transition-colors hover:border-white/20 hover:text-white"
          >
            <RotateCcw size={11} />
            Example
          </button>
          <button
            type="button"
            onClick={() => setResult(onRun(script))}
            className="inline-flex items-center gap-1.5 rounded-md border border-sky-400/30 bg-sky-400/15 px-2 py-1 text-[10px] font-semibold text-sky-200 transition-colors hover:bg-sky-400/25"
          >
            <Play size={11} />
            Run script
          </button>
        </div>
      </header>

      <div className="grid gap-4 p-4 lg:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">
        <div>
          <label
            htmlFor="batch-script"
            className="mb-1.5 block text-[10px] uppercase tracking-wider text-slate-500"
          >
            Script
          </label>
          <textarea
            id="batch-script"
            value={script}
            onChange={(event) => setScript(event.target.value)}
            rows={13}
            spellCheck={false}
            className="w-full resize-y rounded-lg border border-white/10 bg-[#090c12] p-3 font-mono text-[11px] leading-relaxed text-slate-200 outline-none transition-colors focus:border-sky-400/60 bhtce-scroll"
          />
          <p className="mt-2 font-mono text-[9px] leading-relaxed text-slate-500">
            VISIT url · BACK · FORWARD · NEW_TAB [url] · SWITCH 1|tab_1 · CLOSE [1|tab_1] ·
            CYCLE_NEXT [LINEAR|MRU] · CYCLE_PREV [LINEAR|MRU]
          </p>
        </div>

        <div>
          <p className="mb-1.5 flex items-center justify-between text-[10px] uppercase tracking-wider text-slate-500">
            <span>Execution trace</span>
            {result && (
              <span className="normal-case tracking-normal text-slate-600">
                {succeeded}/{result.lines.length} succeeded
              </span>
            )}
          </p>
          {result ? (
            <div className="max-h-[286px] space-y-1.5 overflow-auto rounded-lg border border-white/10 bg-[#090c12] p-2 bhtce-scroll">
              {result.lines.length === 0 && (
                <p className="px-2 py-6 text-center text-[11px] text-slate-500">
                  The script had no executable lines.
                </p>
              )}
              {result.lines.map((line) => (
                <div
                  key={`${line.lineNumber}-${line.input}`}
                  className="flex items-start gap-2 rounded-md border border-white/5 bg-white/[0.02] px-2 py-1.5"
                >
                  <span className="w-6 shrink-0 pt-0.5 font-mono text-[9px] text-slate-600">
                    {line.lineNumber}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-mono text-[10px] text-slate-200">{line.input}</p>
                    <p
                      className={`text-[10px] ${
                        line.status === 'OK'
                          ? 'text-slate-500'
                          : line.status === 'SYNTAX_ERROR'
                            ? 'text-rose-300'
                            : 'text-amber-300'
                      }`}
                    >
                      {line.message}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded border px-1.5 py-0.5 text-[9px] font-semibold ${
                      line.status === 'SYNTAX_ERROR' ? SYNTAX_TONE : STATUS_TONES[line.status]
                    }`}
                  >
                    {line.status === 'SYNTAX_ERROR' ? 'SYNTAX' : line.status}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex h-[286px] items-center justify-center rounded-lg border border-dashed border-white/10 bg-[#090c12] px-6 text-center text-[11px] text-slate-500">
              Run the script to replay every command through the engine and see the logged statuses.
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
