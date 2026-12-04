import { ExternalLink, FileCode2 } from 'lucide-react';
import { ENGINEERING_PROOF, REPO_LINKS } from '../../content/landing';

export default function InvariantsSection() {
  return (
    <section
      id="invariants"
      aria-labelledby="invariants-heading"
      className="mx-auto w-full max-w-6xl border-t border-[var(--border-subtle)] px-6 py-16 md:py-24"
    >
      <div className="max-w-2xl">
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--text-plum)]">
          VERIFICATION
        </p>
        <h2
          id="invariants-heading"
          className="mt-3 font-editorial text-3xl font-bold leading-[1.15] text-[var(--text-primary)] sm:text-4xl"
        >
          Every transition executes. Six invariants prove it.
        </h2>
      </div>

      {/* Column Headers */}
      <div className="mt-10 hidden grid-cols-12 border-b border-[var(--border-subtle)] pb-3 text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--text-muted)] md:grid">
        <div className="col-span-5">INVARIANT CHECK</div>
        <div className="col-span-7">GUARANTEE</div>
      </div>

      {/* Numbered Split Rows (01 to 06) */}
      <ol className="divide-y divide-[var(--border-subtle)] border-b border-[var(--border-subtle)]">
        {ENGINEERING_PROOF.invariants.map((inv, idx) => {
          const rowNum = String(idx + 1).padStart(2, '0');
          return (
            <li
              key={inv.id}
              className="grid grid-cols-1 gap-4 py-5 md:grid-cols-12 md:items-center"
            >
              <div className="flex flex-wrap items-center gap-3 md:col-span-5">
                <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--bg-pill-lavender)] font-editorial-mono text-xs font-semibold text-[var(--text-plum)]">
                  {rowNum}
                </span>
                <div>
                  <span className="inline-block rounded bg-[var(--bg-pill-lavender)] px-2 py-0.5 font-editorial-mono text-xs font-medium text-[var(--text-plum)]">
                    {inv.id}
                  </span>
                  <p className="mt-1 text-sm font-semibold text-[var(--text-primary)]">
                    {inv.title}
                  </p>
                </div>
              </div>

              <div className="md:col-span-7">
                <p className="font-editorial-mono text-[13px] leading-relaxed text-[var(--text-secondary)]">
                  {inv.rule}
                </p>
              </div>
            </li>
          );
        })}
      </ol>

      {/* Footer note with direct GitHub source links */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-4 text-xs text-[var(--text-secondary)]">
        <p>
          Evaluated synchronously inside <code className="font-editorial-mono text-[var(--text-plum)]">invariants.ts</code> after every dispatched action.
        </p>
        <div className="flex flex-wrap items-center gap-2.5">
          <a
            href={REPO_LINKS.reducer}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-1.5 font-editorial-mono text-xs font-medium text-[var(--text-plum-deep)] transition-colors hover:bg-[var(--bg-pill-lavender)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          >
            <span>browserEngine.ts</span>
            <ExternalLink size={11} aria-hidden="true" />
          </a>
          <a
            href={REPO_LINKS.vitestSuite}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-pill-mint)] px-3.5 py-1.5 font-editorial-mono text-xs font-semibold text-[var(--text-mint)] transition-opacity hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          >
            <FileCode2 size={12} aria-hidden="true" />
            <span>browserEngine.test.ts</span>
            <ExternalLink size={11} aria-hidden="true" />
          </a>
        </div>
      </div>
    </section>
  );
}
