import React, { useEffect, useRef, useState } from 'react';
import { PROCESS_STEPS, WHY_US_POINTS } from '../data/sourcingData';
import { Reveal } from './Reveal';

export const ProcessAndWhy: React.FC = () => {
  const sectionRef = useRef<HTMLDivElement>(null);
  const [lineVisible, setLineVisible] = useState(false);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setLineVisible(true);
      return;
    }
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setLineVisible(true);
          obs.disconnect();
        }
      },
      { threshold: 0.2 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return (
    <>
      {/* How sourcing works */}
      <section id="process" ref={sectionRef} className="border-b border-[var(--border)] bg-white py-16 md:py-24">
        <div className="mx-auto max-w-[1200px] px-4 md:px-6">
          <Reveal className="max-w-2xl">
            <p className="text-sm font-semibold text-[var(--accent)]">How sourcing works</p>
            <h2 className="font-display mt-2 text-2xl font-bold tracking-tight text-[var(--brand-dark)] md:text-4xl">
              From specification to dispatch
            </h2>
            <p className="mt-3 text-sm text-[var(--muted)] md:text-base">
              Standard five-stage sourcing workflow. Confirm applicable stages with our team when finalizing your enquiry.
            </p>
          </Reveal>

          <div className="relative mt-12">
            {/* Scroll-drawn horizontal connector line on desktop */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-0 right-0 top-[22px] hidden h-[2px] bg-[#0a4b47]/12 lg:block"
            >
              <div
                className="h-full origin-left bg-[var(--accent)] transition-transform duration-700 ease-out"
                style={{ transform: lineVisible ? 'scaleX(1)' : 'scaleX(0)' }}
              />
            </div>

            <ol className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-5">
              {PROCESS_STEPS.map((step, idx) => (
                <li key={step.number} className="relative flex flex-col">
                  <Reveal delayMs={idx * 80}>
                    <span className="font-mono-num relative z-10 inline-flex h-11 w-11 items-center justify-center rounded-full border-2 border-[var(--accent)] bg-white text-sm font-semibold text-[var(--brand-dark)] shadow-sm transition-transform duration-300 hover:scale-105">
                      {step.number}
                    </span>
                    <h3 className="font-display mt-4 text-base font-semibold text-[var(--brand-dark)]">
                      {step.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
                      {step.description}
                    </p>
                  </Reveal>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* Why us */}
      <section id="why-us" className="border-b border-[var(--border)] bg-[var(--surface-alt)] py-16 md:py-24">
        <div className="mx-auto max-w-[1200px] px-4 md:px-6">
          <Reveal className="max-w-2xl">
            <p className="text-sm font-semibold text-[var(--accent)]">Why Veersourcing</p>
            <h2 className="font-display mt-2 text-2xl font-bold tracking-tight text-[var(--brand-dark)] md:text-4xl">
              Practical sourcing without noise
            </h2>
          </Reveal>

          <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2">
            {WHY_US_POINTS.map((pt, idx) => (
              <Reveal key={pt.number} delayMs={(idx % 2) * 80}>
                <div className="vs-card-lift h-full rounded-[var(--radius-card)] border border-[var(--border)] bg-white p-6">
                  <span className="font-mono-num text-xs font-semibold text-[var(--accent)]">
                    {pt.number}
                  </span>
                  <h3 className="font-display mt-2 text-lg font-semibold text-[var(--brand-dark)]">
                    {pt.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
                    {pt.description}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
    </>
  );
};
