import React, { useEffect, useState } from 'react';
import { ArrowUpRight, CheckCircle2, X } from 'lucide-react';
import { SOURCING_CATEGORIES, SourcingCategory } from '../data/sourcingData';
import { Reveal } from './Reveal';

interface CategoriesSectionProps {
  onSourceCategory: (categoryId: string) => void;
}

export const CategoriesSection: React.FC<CategoriesSectionProps> = ({ onSourceCategory }) => {
  const [active, setActive] = useState<SourcingCategory | null>(null);

  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActive(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [active]);

  const renderVisual = (cat: SourcingCategory, heightClass = 'h-48') => (
    <img
      src={cat.image || ''}
      alt={cat.imageAlt || cat.name}
      referrerPolicy="no-referrer"
      className={`w-full ${heightClass} object-cover transition-transform duration-500 ease-out group-hover:scale-[1.05]`}
    />
  );

  return (
    <section id="categories" className="border-b border-[var(--border)] bg-white py-16 md:py-24">
      <div className="mx-auto max-w-[1200px] px-4 md:px-6">
        <Reveal className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-sm font-semibold text-[var(--accent)]">Sourcing categories</p>
            <h2 className="font-display mt-2 text-2xl font-bold tracking-tight text-[var(--brand-dark)] md:text-4xl">
              Seven categories, one buyer desk
            </h2>
          </div>
          <p className="max-w-[44ch] text-sm text-[var(--muted)] md:text-right">
            Select any category to inspect item scope, details needed for a quote, and pre-fill the Requirement Builder.
          </p>
        </Reveal>

        <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {SOURCING_CATEGORIES.map((cat, idx) => (
            <Reveal
              key={cat.id}
              delayMs={(idx % 3) * 70}
              className={idx === 0 ? 'lg:col-span-2' : ''}
            >
              <button
                type="button"
                onClick={() => setActive(cat)}
                className="group vs-card-lift flex h-full w-full flex-col overflow-hidden rounded-[var(--radius-card)] border border-[var(--border)] bg-white text-left"
              >
                <div className="relative overflow-hidden border-b border-[var(--border)] bg-[var(--surface-alt)]">
                  {renderVisual(cat, idx === 0 ? 'h-56 md:h-64' : 'h-48')}
                  <div
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#072826]/30 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                    aria-hidden="true"
                  />
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="font-display text-lg font-semibold text-[var(--brand-dark)]">
                      0{idx + 1}. {cat.name}
                    </h3>
                    <ArrowUpRight
                      className="mt-0.5 h-4 w-4 shrink-0 text-[var(--muted)] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--accent)]"
                      aria-hidden="true"
                    />
                  </div>
                  <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-[var(--muted)]">
                    {cat.summary}
                  </p>
                  <span className="mt-4 text-xs font-semibold text-[var(--accent)]">
                    View scope &amp; quote checklist
                  </span>
                </div>
              </button>
            </Reveal>
          ))}
        </div>
      </div>

      {/* Category detail dialog */}
      {active && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#072826]/55 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cat-dialog-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setActive(null);
          }}
        >
          <div className="modal-animate max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-[var(--radius-card)] border border-[var(--border-strong)] bg-white shadow-[var(--shadow-soft)]">
            <div className="relative overflow-hidden border-b border-[var(--border)] bg-[var(--surface-alt)]">
              {renderVisual(active, 'h-56 md:h-64')}
              <button
                type="button"
                onClick={() => setActive(null)}
                aria-label="Close category dialog"
                className="absolute right-3 top-3 inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-[var(--brand-dark)] shadow hover:bg-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6">
              <p className="text-xs font-semibold text-[var(--accent)]">Category overview</p>
              <h3 id="cat-dialog-title" className="font-display mt-1 text-2xl font-bold text-[var(--brand-dark)]">
                {active.name}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">{active.summary}</p>

              <div className="mt-6 grid gap-6 md:grid-cols-2">
                <div>
                  <h4 className="text-sm font-semibold text-[var(--brand-dark)]">Item examples</h4>
                  <ul className="mt-3 space-y-2 text-sm text-[var(--muted)]">
                    {active.itemExamples.map((ex) => (
                      <li key={ex} className="flex items-start gap-2">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent)]" aria-hidden="true" />
                        <span>{ex}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h4 className="text-sm font-semibold text-[var(--brand-dark)]">Details needed for a quote</h4>
                  <ul className="mt-3 space-y-2 text-sm text-[var(--muted)]">
                    {active.quoteChecklist.map((q) => (
                      <li key={q} className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" aria-hidden="true" />
                        <span>{q}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <p className="mt-6 text-xs text-[var(--muted)]">
                Drawings, BOMs, and specification sheets are not uploaded on this site. Share them via WhatsApp or email after submitting your requirement.
              </p>

              <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setActive(null)}
                  className="vs-btn-motion min-h-[44px] rounded-full border border-[var(--border-strong)] px-5 text-sm font-medium text-[var(--brand-dark)] hover:bg-[var(--surface-alt)]"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const id = active.id;
                    setActive(null);
                    onSourceCategory(id);
                  }}
                  className="vs-btn-motion min-h-[44px] rounded-full bg-[var(--accent)] px-6 text-sm font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]"
                >
                  Source this
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
