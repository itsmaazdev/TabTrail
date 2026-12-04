import { useId, useState } from 'react';
import { CheckCircle2, ChevronDown, ExternalLink, FileCode2, ShieldCheck } from 'lucide-react';
import { ENGINEERING_PROOF, REPO_LINKS } from '../../content/landing';

export default function EngineeringProof() {
  const [checklistOpen, setChecklistOpen] = useState(false);
  const drawerId = useId();

  return (
    <section
      id="proof"
      aria-labelledby="engineering-proof-heading"
      className="mx-auto w-full max-w-[1160px] border-t border-line px-4 py-14 sm:px-6 md:py-16"
    >
      <div className="theme-panel rounded-[var(--radius-lg)] border border-line bg-surface-1 p-6 sm:p-7">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:items-start">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-filament">
              {ENGINEERING_PROOF.eyebrow}
            </p>
            <h2
              id="engineering-proof-heading"
              className="mt-2 text-lg font-semibold tracking-tight text-ink-1"
            >
              {ENGINEERING_PROOF.whyTitle}
            </h2>
            <p className="mt-2.5 text-[14px] leading-relaxed text-ink-2">
              {ENGINEERING_PROOF.whyBody}
            </p>
          </div>

          <div className="flex flex-col gap-3 rounded-[var(--radius-md)] border border-line bg-well p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldCheck size={15} className="text-pass" aria-hidden="true" />
                <span className="text-sm font-medium text-ink-1">
                  {ENGINEERING_PROOF.invariantsTitle}
                </span>
              </div>
              <button
                type="button"
                aria-expanded={checklistOpen}
                aria-controls={drawerId}
                onClick={() => setChecklistOpen((open) => !open)}
                className="inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] border border-line-strong bg-surface-2 px-2.5 py-1 text-xs font-medium text-ink-1 transition-colors hover:border-filament hover:bg-surface-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              >
                <span>{checklistOpen ? 'Hide invariants' : 'Inspect 6 invariants'}</span>
                <ChevronDown
                  size={13}
                  aria-hidden="true"
                  className={`transition-transform ${checklistOpen ? 'rotate-180' : ''}`}
                />
              </button>
            </div>

            <p className="text-xs leading-relaxed text-ink-3">
              Every dispatched action evaluates all six structural invariants in{' '}
              <code className="font-mono text-ink-2">invariants.ts</code> before returning state.
            </p>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <a
                href={REPO_LINKS.vitestSuite}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] border border-pass/35 bg-pass/10 px-2.5 py-1.5 font-mono text-xs font-medium text-pass transition-colors hover:bg-pass/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              >
                <FileCode2 size={13} aria-hidden="true" />
                <span>{ENGINEERING_PROOF.vitestLabel}</span>
                <ExternalLink size={11} aria-hidden="true" />
              </a>
              <a
                href={REPO_LINKS.reducer}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] border border-line bg-surface-2 px-2.5 py-1.5 font-mono text-xs text-ink-2 transition-colors hover:border-line-strong hover:text-ink-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              >
                <span>{ENGINEERING_PROOF.reducerLabel}</span>
                <ExternalLink size={11} aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>

        {checklistOpen && (
          <div id={drawerId} className="bhtce-fade mt-6 border-t border-line pt-5">
            <ul
              aria-label="Six verified engine invariants"
              className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3"
            >
              {ENGINEERING_PROOF.invariants.map((inv) => (
                <li
                  key={inv.id}
                  className="flex flex-col justify-between gap-2 rounded-[var(--radius-md)] border border-line bg-well p-3.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-mono text-[11px] font-medium text-cursor">
                      {inv.id}
                    </span>
                    <CheckCircle2
                      size={14}
                      className="mt-0.5 shrink-0 text-pass"
                      aria-hidden="true"
                    />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-ink-1">{inv.title}</p>
                    <p className="mt-1 font-mono text-[11px] leading-relaxed text-ink-3">
                      {inv.rule}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
