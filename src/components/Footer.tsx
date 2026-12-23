import React from 'react';
import { SiteConfig, SOURCING_CATEGORIES } from '../data/sourcingData';
import { BrandMark } from './BrandMark';

interface FooterProps {
  config: SiteConfig;
  onOpenLegal: (page: 'about' | 'privacy' | 'terms') => void;
  onOpenCategory: (categoryId: string) => void;
  onOpenAdmin: () => void;
  onOpenDashboard: () => void;
}

export const Footer: React.FC<FooterProps> = ({
  config,
  onOpenLegal,
  onOpenCategory,
  onOpenAdmin,
  onOpenDashboard,
}) => {
  return (
    <footer className="bg-white py-12 text-sm text-[var(--muted)]">
      <div className="mx-auto max-w-[1200px] px-4 md:px-6">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          <div className="md:col-span-4">
            <BrandMark compact />
            <p className="mt-4 max-w-xs text-xs leading-relaxed text-[var(--muted)]">
              {config.tagline}. B2B sourcing coordination across seven core categories. No published prices or target-price fields.
            </p>
            <p className="mt-3 text-xs font-medium text-[var(--brand-dark)]">{config.email}</p>
            {config.phones && (
              <p className="mt-1 text-xs text-[var(--muted)]">{config.phones}</p>
            )}
          </div>

          <div className="md:col-span-4">
            <h3 className="text-xs font-semibold text-[var(--brand-dark)]">Categories</h3>
            <ul className="mt-3 grid grid-cols-1 gap-2 text-xs">
              {SOURCING_CATEGORIES.map((c) => (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => onOpenCategory(c.id)}
                    className="hover:text-[var(--accent)]"
                  >
                    {c.name}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-2">
            <h3 className="text-xs font-semibold text-[var(--brand-dark)]">Company</h3>
            <ul className="mt-3 space-y-2 text-xs">
              <li>
                <button type="button" onClick={() => onOpenLegal('about')} className="hover:text-[var(--accent)]">
                  About us
                </button>
              </li>
              <li>
                <a href="#contact" className="hover:text-[var(--accent)]">
                  Contact
                </a>
              </li>
              <li>
                <button type="button" onClick={() => onOpenLegal('privacy')} className="hover:text-[var(--accent)]">
                  Privacy
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onOpenLegal('terms')} className="hover:text-[var(--accent)]">
                  Terms
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2">
            <h3 className="text-xs font-semibold text-[var(--brand-dark)]">Location</h3>
            <p className="mt-3 text-xs font-medium text-[var(--brand-dark)]">
              {config.address || 'Pune & Kolhapur, Maharashtra, India'}
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-[var(--muted)]">
              Operating online for buyer RFQs and supplier onboarding.
            </p>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-[var(--border)] pt-6 text-xs sm:flex-row sm:items-center">
          <p>&copy; {new Date().getFullYear()} {config.companyName}. All rights reserved.</p>
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={onOpenDashboard}
              className="text-[var(--muted)] underline-offset-4 hover:text-[var(--accent)] hover:underline"
            >
              Leads Dashboard
            </button>
            <button
              type="button"
              onClick={onOpenAdmin}
              className="text-[var(--muted)] underline-offset-4 hover:text-[var(--accent)] hover:underline"
            >
              Admin Panel
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
};
