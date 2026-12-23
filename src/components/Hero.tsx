import React from 'react';
import { HERO_IMAGE, SiteConfig } from '../data/sourcingData';
import { ArrowRight } from 'lucide-react';

interface HeroProps {
  config: SiteConfig;
  onSendRequirement: () => void;
  onBecomeSupplier: () => void;
}

export const Hero: React.FC<HeroProps> = ({ config, onSendRequirement, onBecomeSupplier }) => {
  return (
    <section
      id="top"
      className="relative overflow-hidden border-b border-[var(--border)] bg-white"
    >
      {/* Subtle architectural pine-teal ambient glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-[#0d7f76]/[0.07] blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-64 bg-gradient-to-b from-[#0a4b47]/[0.04] to-transparent"
      />

      <div className="relative mx-auto grid max-w-[1240px] items-stretch gap-8 px-4 py-12 md:px-8 md:py-16 lg:grid-cols-12 lg:gap-12">
        {/* Buyer-first copy column */}
        <div className="flex flex-col justify-center lg:col-span-6">
          <p className="hero-stagger-1 text-sm font-semibold text-[var(--accent)]">
            {config.tagline} · Sourcing Agent from India
          </p>
          <h1
            className="hero-stagger-2 font-display mt-4 font-bold tracking-tight text-[var(--brand-dark)]"
            style={{
              fontSize: 'clamp(2.15rem, 3.9vw, 3.2rem)',
              lineHeight: 1.1,
              textWrap: 'balance',
            }}
          >
            {config.heroHeadline}
          </h1>
          <p className="hero-stagger-3 mt-5 max-w-[54ch] text-base leading-relaxed text-[var(--muted)] md:text-[17px]">
            {config.heroSubheadline}
          </p>
          <div className="hero-stagger-4 mt-8 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onSendRequirement}
              className="vs-btn-motion inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-[var(--accent)] px-7 py-3 text-sm font-semibold text-[var(--accent-ink)] shadow-[0_12px_24px_-10px_rgba(13,127,118,0.55)] hover:bg-[var(--accent-hover)]"
            >
              Send requirement
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onBecomeSupplier}
              className="vs-btn-motion inline-flex min-h-[48px] items-center justify-center rounded-full border border-[var(--border-strong)] bg-white px-6 py-3 text-sm font-semibold text-[var(--brand-dark)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
            >
              Become a supplier
            </button>
          </div>
          <div className="hero-stagger-4 mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[var(--border)] pt-5 text-xs font-medium text-[var(--muted)]">
            <span>{config.address || 'Pune & Kolhapur, Maharashtra'}</span>
            <span aria-hidden="true">·</span>
            <span>7 industrial &amp; agri categories</span>
            <span aria-hidden="true">·</span>
            <span>Online Pan-India &amp; global desk</span>
          </div>
        </div>

        {/* High-impact 16:9 industrial photography with gentle float */}
        <div className="hero-stagger-3 relative flex lg:col-span-6">
          <div className="hero-float relative w-full overflow-hidden rounded-[18px] border border-[var(--border)] bg-[var(--surface-alt)] shadow-[0_24px_54px_-24px_rgba(7,40,38,0.34)]">
            <img
              src={HERO_IMAGE}
              alt="Veersourcing India sourcing agent — precision CNC gears, polymer granules, PCB assembly, and corrugated packaging"
              referrerPolicy="no-referrer"
              className="h-full min-h-[260px] w-full object-cover md:min-h-[380px]"
            />
            <div
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#072826]/82 via-[#072826]/12 to-transparent"
              aria-hidden="true"
            />
            <div className="absolute inset-x-0 bottom-0 p-5 md:p-6">
              <p className="text-xs font-medium text-white/95 md:text-[13px]">
                Farm produce · CNC/VMC machining · Packaging · Polymers · Electronics · Electrical · Textiles
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
