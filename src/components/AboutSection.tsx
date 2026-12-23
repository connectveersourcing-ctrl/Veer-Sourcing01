import React from 'react';
import { SiteConfig } from '../data/sourcingData';
import { BrandMark } from './BrandMark';
import { Reveal } from './Reveal';

interface AboutSectionProps {
  config: SiteConfig;
}

export const AboutSection: React.FC<AboutSectionProps> = ({ config }) => {
  return (
    <section id="about" className="border-b border-[var(--border)] bg-[var(--surface-alt)] py-16 md:py-20">
      <div className="mx-auto grid max-w-[1200px] gap-10 px-4 md:px-6 lg:grid-cols-12 lg:items-center">
        <Reveal className="lg:col-span-5">
          <p className="text-sm font-semibold text-[var(--accent)]">About Veersourcing</p>
          <h2 className="font-display mt-2 text-2xl font-bold tracking-tight text-[var(--brand-dark)] md:text-4xl">
            {config.aboutHeading}
          </h2>
          <div className="mt-6">
            <BrandMark blendWithBg />
          </div>
        </Reveal>
        <Reveal delayMs={100} className="lg:col-span-7">
          <p className="max-w-[65ch] text-base leading-relaxed text-[var(--muted)] md:text-[17px]">
            {config.aboutBody}
          </p>
          <div className="mt-8 grid grid-cols-1 gap-4 border-t border-[var(--border)] pt-6 sm:grid-cols-3">
            <div>
              <p className="text-xs font-medium text-[var(--muted)]">Operating model</p>
              <p className="mt-1 text-sm font-semibold text-[var(--brand-dark)]">B2B Sourcing Desk</p>
            </div>
            <div>
              <p className="text-xs font-medium text-[var(--muted)]">Categories covered</p>
              <p className="mt-1 text-sm font-semibold text-[var(--brand-dark)]">Seven industrial &amp; agri sectors</p>
            </div>
            <div>
              <p className="text-xs font-medium text-[var(--muted)]">Direct contact</p>
              <p className="mt-1 truncate text-sm font-semibold text-[var(--brand-dark)]">{config.email}</p>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
};
