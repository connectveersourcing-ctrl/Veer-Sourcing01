import React, { useState } from 'react';
import { ArrowUpRight, ChevronDown, Globe, Mail, MapPin, MessageCircle, Phone, ShieldCheck } from 'lucide-react';
import { FAQ_ITEMS, SiteConfig } from '../data/sourcingData';
import { Reveal } from './Reveal';

interface FaqAndContactProps {
  config: SiteConfig;
  onOpenWhatsAppGate: (categoryContext: string) => void;
  onSendRequirement: () => void;
}

/**
 * Last enquiry form (#eform) intentionally removed.
 * Areas served reflects online-only operations without office references.
 */
export const FaqAndContact: React.FC<FaqAndContactProps> = ({
  config,
  onOpenWhatsAppGate,
  onSendRequirement,
}) => {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <>
      {/* FAQ Accordion */}
      <section id="faq" className="border-b border-[var(--border)] bg-[var(--surface-alt)] py-16 md:py-24">
        <div className="mx-auto grid max-w-[1200px] gap-10 px-4 md:px-6 lg:grid-cols-12">
          <Reveal className="lg:col-span-4">
            <p className="text-sm font-semibold text-[var(--accent)]">Support &amp; FAQ</p>
            <h2 className="font-display mt-2 text-2xl font-bold tracking-tight text-[var(--brand-dark)] md:text-3xl">
              Common buyer questions
            </h2>
            <p className="mt-3 text-sm text-[var(--muted)]">
              Straight answers on pricing policy, drawings, response timelines, and supplier onboarding.
            </p>
          </Reveal>
          <Reveal delayMs={80} className="lg:col-span-8">
            <div className="divide-y divide-[var(--border)] rounded-[var(--radius-card)] border border-[var(--border)] bg-white shadow-sm">
              {FAQ_ITEMS.map((faq, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={faq.question}>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="flex min-h-[58px] w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-[var(--brand-dark)] transition-colors hover:text-[var(--accent)] md:px-6 md:text-[15px]"
                    >
                      <span>{faq.question}</span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-[var(--muted)] transition-transform duration-200 ${
                          isOpen ? 'rotate-180 text-[var(--accent)]' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                    {isOpen && (
                      <div className="px-5 pb-5 text-sm leading-relaxed text-[var(--muted)] md:px-6 tab-fade">
                        {faq.answer}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </Reveal>
        </div>
      </section>

      {/* Areas served — Pune, Kolhapur & online sourcing desk */}
      <section id="areas" className="border-b border-[var(--border)] bg-white py-14 md:py-16">
        <div className="mx-auto max-w-[1200px] px-4 md:px-6">
          <Reveal>
            <p className="text-sm font-semibold text-[var(--accent)]">Areas served</p>
            <h2 className="font-display mt-2 text-2xl font-bold text-[var(--brand-dark)] md:text-3xl">
              {config.address || 'Pune & Kolhapur, Maharashtra, India'}
            </h2>
            <p className="mt-2 max-w-[66ch] text-sm leading-relaxed text-[var(--muted)] md:text-base">
              Based in Pune and Kolhapur and operating completely online, we accept enquiries from buyers and suppliers across India and abroad through our Requirement Builder, email, and WhatsApp.
            </p>
          </Reveal>
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Reveal delayMs={60}>
              <div className="vs-card-lift flex items-start gap-3.5 rounded-xl border border-[var(--border)] bg-[var(--surface-alt)]/70 p-5">
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
                  <Globe className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-sm font-semibold text-[var(--brand-dark)]">Online enquiry coverage</h3>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--muted)]">
                    Submit requirements online from your country and share your optional city or area for smoother coordination.
                  </p>
                </div>
              </div>
            </Reveal>
            <Reveal delayMs={120}>
              <div className="vs-card-lift flex items-start gap-3.5 rounded-xl border border-[var(--border)] bg-[var(--surface-alt)]/70 p-5">
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
                  <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-sm font-semibold text-[var(--brand-dark)]">Digital-first coordination</h3>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--muted)]">
                    Specifications, drawings, and BOMs are coordinated remotely over email or WhatsApp after RFQ submission.
                  </p>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* Contact section */}
      <section id="contact" className="border-b border-[var(--border)] bg-[var(--surface-alt)] py-16 md:py-24">
        <div className="mx-auto max-w-[1200px] px-4 md:px-6">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
            <Reveal className="lg:col-span-6">
              <p className="text-sm font-semibold text-[var(--accent)]">Contact</p>
              <h2 className="font-display mt-2 text-2xl font-bold tracking-tight text-[var(--brand-dark)] md:text-4xl">
                Connect with our sourcing desk
              </h2>
              <p className="mt-3 text-sm font-semibold text-[var(--accent)]">
                {config.responseTimeText}
              </p>
              <p className="mt-3 max-w-[50ch] text-sm leading-relaxed text-[var(--muted)] md:text-base">
                Submit your structured specifications via the 5-step Requirement Builder above, or reach out directly by email or WhatsApp.
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={onSendRequirement}
                  className="vs-btn-motion inline-flex min-h-[48px] items-center gap-2 rounded-full bg-[var(--accent)] px-6 text-sm font-semibold text-[var(--accent-ink)] shadow-md shadow-[#0d7f76]/20 hover:bg-[var(--accent-hover)]"
                >
                  Open Requirement Builder
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onOpenWhatsAppGate('')}
                  className="vs-btn-motion inline-flex min-h-[48px] items-center gap-2 rounded-full border border-[var(--border-strong)] bg-white px-5 text-sm font-semibold text-[var(--brand-dark)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  Message on WhatsApp
                </button>
              </div>
            </Reveal>

            <Reveal delayMs={100} className="lg:col-span-6">
              <div className="vs-card-lift grid gap-6 rounded-[var(--radius-card)] border border-[var(--border)] bg-white p-6 shadow-[var(--shadow-soft)] md:p-8 sm:grid-cols-2">
                <div className="flex items-start gap-3 sm:col-span-2">
                  <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
                    <Mail className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs text-[var(--muted)]">Email</p>
                    <a
                      href={`mailto:${config.email}`}
                      className="break-all text-sm font-semibold text-[var(--brand-dark)] hover:text-[var(--accent)]"
                    >
                      {config.email}
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
                    <Phone className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-xs text-[var(--muted)]">Phone</p>
                    <a
                      href={`tel:${(config.phones || '+91 7676873015').replace(/\s+/g, '')}`}
                      className="text-sm font-semibold text-[var(--brand-dark)] hover:text-[var(--accent)] tabular-nums"
                    >
                      {config.phones || '+91 7676873015'}
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
                    <Globe className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-xs text-[var(--muted)]">Mode of operation</p>
                    <p className="text-sm font-semibold text-[var(--brand-dark)]">
                      Online sourcing desk
                    </p>
                  </div>
                </div>

                {config.address && (
                  <div className="flex items-start gap-3 border-t border-[var(--border)] pt-4 sm:col-span-2">
                    <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
                      <MapPin className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-xs text-[var(--muted)]">Address</p>
                      <p className="text-sm font-semibold text-[var(--brand-dark)]">
                        {config.address}
                      </p>
                    </div>
                  </div>
                )}

                {config.gstin && (
                  <div className="border-t border-[var(--border)] pt-4 sm:col-span-2">
                    <p className="text-xs text-[var(--muted)]">GSTIN</p>
                    <p className="mt-1 text-sm font-medium text-[var(--brand-dark)]">
                      {config.gstin}
                    </p>
                  </div>
                )}
              </div>
            </Reveal>
          </div>
        </div>
      </section>
    </>
  );
};
