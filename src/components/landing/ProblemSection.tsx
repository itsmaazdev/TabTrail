import { CheckCircle2, AlertTriangle } from 'lucide-react';
import { PROBLEM_COMPARISON } from '../../content/landing';

export default function ProblemSection() {
  return (
    <section
      aria-labelledby="problem-heading"
      className="mx-auto w-full max-w-6xl border-t border-[var(--border-subtle)] px-6 py-16 md:py-24"
    >
      <div className="max-w-2xl">
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--text-plum)]">
          {PROBLEM_COMPARISON.eyebrow}
        </p>
        <h2
          id="problem-heading"
          className="mt-3 font-editorial text-3xl font-bold leading-[1.15] text-[var(--text-primary)] sm:text-4xl"
        >
          {PROBLEM_COMPARISON.headline}
        </h2>
      </div>

      {/* Two-column comparison */}
      <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Typical Mutable UI */}
        <article className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-7 shadow-xs">
          <div className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#E59224]/15 text-[#B45309]">
              <AlertTriangle size={14} aria-hidden="true" />
            </span>
            <h3 className="font-editorial text-xl font-bold text-[var(--text-primary)]">
              {PROBLEM_COMPARISON.mutableTitle}
            </h3>
          </div>
          <ul className="mt-5 space-y-3.5 text-[15px] leading-[1.65] text-[var(--text-secondary)]">
            {PROBLEM_COMPARISON.mutablePoints.map((point) => (
              <li key={point} className="flex items-start gap-2.5">
                <span
                  aria-hidden="true"
                  className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#E59224]"
                />
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </article>

        {/* With TabTrail */}
        <article className="rounded-2xl border border-[var(--accent-plum)]/25 bg-[var(--bg-surface)] p-7 shadow-xs">
          <div className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--bg-pill-mint)] text-[var(--text-mint)]">
              <CheckCircle2 size={14} aria-hidden="true" />
            </span>
            <h3 className="font-editorial text-xl font-bold text-[var(--text-primary)]">
              {PROBLEM_COMPARISON.tabtrailTitle}
            </h3>
          </div>
          <ul className="mt-5 space-y-3.5 text-[15px] leading-[1.65] text-[var(--text-secondary)]">
            {PROBLEM_COMPARISON.tabtrailPoints.map((point) => (
              <li key={point} className="flex items-start gap-2.5">
                <span
                  aria-hidden="true"
                  className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent-plum)]"
                />
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </article>
      </div>

      {/* Visual contrast strip: scattered failure tags vs central verified plum card */}
      <div className="mt-6 flex flex-col items-center justify-between gap-5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-6 py-6 md:flex-row">
        <div className="flex flex-wrap items-center justify-center gap-2 md:justify-start">
          {PROBLEM_COMPARISON.failureTags.map((tag) => (
            <span
              key={tag}
              className="rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-1.5 font-editorial-mono text-xs text-[var(--text-muted)] line-through decoration-[#E59224]/70"
            >
              {tag}
            </span>
          ))}
        </div>

        <span
          aria-hidden="true"
          className="hidden font-editorial-mono text-xs text-[var(--text-muted)] md:inline"
        >
          →
        </span>

        <div className="inline-flex shrink-0 items-center gap-2.5 rounded-full bg-[#2A0F42] px-5 py-2.5 text-xs font-semibold text-white shadow-sm">
          <span className="h-2 w-2 rounded-full bg-[#34D399]" aria-hidden="true" />
          <span>{PROBLEM_COMPARISON.verifiedPill}</span>
        </div>
      </div>
    </section>
  );
}
