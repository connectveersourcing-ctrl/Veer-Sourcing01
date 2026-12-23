import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { FAQ_ITEMS, SiteConfig } from '../data/sourcingData';

interface LegalPageModalProps {
  page: 'about' | 'privacy' | 'terms' | null;
  config: SiteConfig;
  onClose: () => void;
}

export const LegalPageModal: React.FC<LegalPageModalProps> = ({ page, config, onClose }) => {
  useEffect(() => {
    if (!page) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [page, onClose]);

  if (!page) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#072826]/55 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-animate max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-[var(--radius-card)] border border-[var(--border-strong)] bg-[var(--surface)] p-6 shadow-[var(--shadow-soft)]">
        <div className="flex items-start justify-between gap-4 border-b border-[var(--border)] pb-4">
          <h2 className="font-display text-2xl font-bold text-[var(--text)]">
            {page === 'about' && `About ${config.companyName}`}
            {page === 'privacy' && 'Privacy Policy'}
            {page === 'terms' && 'Terms of Use'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border)] text-[var(--text)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 space-y-4 text-sm leading-relaxed text-[var(--muted)]">
          {page === 'about' && (
            <>
              <p>{config.aboutBody}</p>
              <h3 className="font-display pt-2 text-base font-semibold text-[var(--text)]">FAQ Snapshot</h3>
              <ul className="space-y-3">
                {FAQ_ITEMS.map((item) => (
                  <li key={item.question}>
                    <p className="font-semibold text-[var(--text)]">{item.question}</p>
                    <p className="mt-1">{item.answer}</p>
                  </li>
                ))}
              </ul>
            </>
          )}

          {page === 'privacy' && (
            <>
              <p>
                Information submitted through Veersourcing forms (name, Indian mobile number, city/area, company, category, and requirement summary) is collected solely to coordinate sourcing enquiries or supplier onboarding.
              </p>
              <p>
                Technical drawings, BOMs, and spec sheets are not uploaded to our web forms. Contact {config.email} to request correction or deletion of submitted contact information.
              </p>
            </>
          )}

          {page === 'terms' && (
            <>
              <p>
                This website serves as a B2B enquiry and supplier-listing platform. No prices, rates, delivery guarantees, or binding commercial offers are published on this site.
              </p>
              <p>
                All commercial terms, specifications, sampling approvals, and inspection criteria are agreed separately in writing between the concerned parties.
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
