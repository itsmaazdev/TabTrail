import { useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { ENGINEERING_FAQ, ENGINEERING_PROOF } from '../../content/landing';

export default function EngineeringProof() {
  const [openId, setOpenId] = useState<string | null>(ENGINEERING_FAQ[0]?.id ?? null);

  return (
    <section
      id="proof"
      aria-labelledby="engineering-proof-heading"
      className="mx-auto w-full max-w-6xl border-t border-[var(--border-subtle)] px-6 py-16 md:py-24"
    >
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
        <div className="lg:col-span-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--text-plum)]">
            {ENGINEERING_PROOF.eyebrow}
          </p>
          <h2
            id="engineering-proof-heading"
            className="mt-3 font-editorial text-3xl font-bold leading-[1.15] text-[var(--text-primary)] sm:text-4xl"
          >
            {ENGINEERING_PROOF.whyTitle}
          </h2>
          <p className="mt-4 text-[15px] leading-[1.65] text-[var(--text-secondary)]">
            {ENGINEERING_PROOF.whyBody}
          </p>
        </div>

        <div className="divide-y divide-[var(--border-subtle)] rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-6 shadow-xs lg:col-span-7">
          {ENGINEERING_FAQ.map((item) => {
            const isOpen = openId === item.id;
            return (
              <div key={item.id} className="py-5">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenId(isOpen ? null : item.id)}
                  className="flex w-full items-center justify-between gap-4 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                >
                  <span className="font-editorial text-lg font-bold text-[var(--text-primary)]">
                    {item.question}
                  </span>
                  <span
                    aria-hidden="true"
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface-muted)] text-[var(--text-plum)]"
                  >
                    {isOpen ? <Minus size={14} /> : <Plus size={14} />}
                  </span>
                </button>
                {isOpen && (
                  <p className="bhtce-fade mt-3 pr-8 text-sm leading-[1.65] text-[var(--text-secondary)]">
                    {item.answer}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
