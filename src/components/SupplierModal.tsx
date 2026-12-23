import React, { useEffect, useState } from 'react';
import { Loader2, X } from 'lucide-react';
import { SOURCING_CATEGORIES } from '../data/sourcingData';
import {
  composeLocation,
  saveEnquiry,
  validateGSTIN,
  validateIndianMobile,
} from '../utils/leadStore';
import { CommonLeadFields, CommonLeadValue } from './CommonLeadFields';
import { SuccessTickSvg } from './BrandMark';

interface SupplierModalProps {
  open: boolean;
  onClose: () => void;
  onOpenPrivacy: () => void;
  onSaved?: () => void;
}

const inputCls =
  'w-full min-h-[46px] rounded-xl border border-[var(--border)] bg-[var(--input-bg)] px-3.5 py-2.5 text-sm text-[var(--text)] placeholder:text-[var(--muted)]/70 transition-colors focus:border-[var(--accent)] focus:bg-white focus:outline-none';

export const SupplierModal: React.FC<SupplierModalProps> = ({
  open,
  onClose,
  onOpenPrivacy,
  onSaved,
}) => {
  const [contact, setContact] = useState<CommonLeadValue>({
    name: '',
    phone: '',
    city: '',
    otherCity: '',
    area: '',
  });
  const [businessName, setBusinessName] = useState('');
  const [selectedCats, setSelectedCats] = useState<string[]>([]);
  const [products, setProducts] = useState('');
  const [capacity, setCapacity] = useState('');
  const [gstin, setGstin] = useState('');
  const [consent, setConsent] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [shake, setShake] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const toggleCat = (name: string) => {
    setSelectedCats((prev) =>
      prev.includes(name) ? prev.filter((c) => c !== name) : [...prev, name]
    );
  };

  const triggerErr = (msg: string) => {
    setErrorMsg(msg);
    setShake(true);
    setTimeout(() => setShake(false), 380);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setErrorMsg('');

    if (!contact.name.trim()) return triggerErr('Please enter your name.');
    if (!validateIndianMobile(contact.phone)) return triggerErr('Enter a valid 10-digit Indian mobile number.');
    if (!contact.city) return triggerErr('Please select your country.');
    if (contact.city === 'Other' && !contact.otherCity.trim()) return triggerErr('Please enter your country.');
    if (!businessName.trim()) return triggerErr('Please enter your business name.');
    if (selectedCats.length === 0) return triggerErr('Select at least one category.');
    if (!products.trim()) return triggerErr('Describe your products or machines.');
    if (!validateGSTIN(gstin)) return triggerErr('GSTIN format is invalid (15 characters expected).');
    if (!consent) return triggerErr('Please accept the privacy consent to apply.');

    const req = [
      `Supplier application - ${businessName.trim()}`,
      selectedCats.join(', '),
      `${products.trim()}${capacity.trim() ? ` (Capacity: ${capacity.trim()})` : ''}`,
      gstin.trim() ? `GSTIN: ${gstin.trim().toUpperCase()}` : '',
    ]
      .filter(Boolean)
      .join(' - ');

    setSubmitting(true);
    try {
      await saveEnquiry({
        name: contact.name,
        phone: contact.phone,
        location: composeLocation(contact.city, contact.otherCity, contact.area),
        requirement: req,
        category: selectedCats[0],
        company: businessName.trim(),
        type: 'Supplier',
      });
      setDone(true);
      onSaved?.();
    } catch {
      triggerErr('Application already submitted. Please wait a moment.');
    } finally {
      setSubmitting(false);
    }
  };

  const resetAndClose = () => {
    setDone(false);
    setErrorMsg('');
    setBusinessName('');
    setSelectedCats([]);
    setProducts('');
    setCapacity('');
    setGstin('');
    setConsent(false);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#072826]/55 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sup-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) resetAndClose();
      }}
    >
      <div className={`modal-animate max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-[var(--radius-card)] border border-[var(--border-strong)] bg-[var(--surface)] p-6 shadow-[var(--shadow-soft)] ${shake ? 'animate-shake' : ''}`}>
        <div className="flex items-start justify-between gap-4 border-b border-[var(--border)] pb-4">
          <div>
            <p className="text-xs font-medium text-[var(--accent)]">Supplier onboarding</p>
            <h2 id="sup-title" className="font-display mt-1 text-2xl font-bold text-[var(--text)]">
              Become a supplier
            </h2>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            aria-label="Close supplier application"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border)] text-[var(--text)] hover:border-[var(--border-strong)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {done ? (
          <div className="flex flex-col items-center py-8 text-center">
            <SuccessTickSvg className="h-14 w-14" />
            <h3 className="font-display mt-4 text-xl font-bold text-[var(--text)]">
              Application received
            </h3>
            <p className="mt-2 max-w-md text-sm text-[var(--muted)]">
              Thank you for applying to list with Veersourcing. Our sourcing desk will review your capabilities and reach out when relevant requirements match.
            </p>
            <button
              type="button"
              onClick={resetAndClose}
              className="mt-6 min-h-[44px] rounded-full bg-[var(--accent)] px-6 text-sm font-semibold text-[var(--accent-ink)]"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-5">
            <div>
              <label htmlFor="sup-biz" className="mb-1.5 block text-xs font-medium text-[var(--muted)]">
                Business name <span className="text-[var(--danger)]">*</span>
              </label>
              <input
                id="sup-biz"
                type="text"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                placeholder="Registered company, farm, or workshop name"
                className={inputCls}
              />
            </div>

            <div>
              <span className="mb-2 block text-xs font-medium text-[var(--muted)]">
                Categories supplied (select one or more) <span className="text-[var(--danger)]">*</span>
              </span>
              <div className="flex flex-wrap gap-2">
                {SOURCING_CATEGORIES.map((c) => {
                  const active = selectedCats.includes(c.name);
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => toggleCat(c.name)}
                      className={`rounded-full px-3.5 py-2 text-xs font-semibold transition-colors ${
                        active
                          ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                          : 'border border-[var(--border)] bg-[var(--input-bg)] text-[var(--muted)] hover:border-[var(--border-strong)] hover:text-[var(--brand-dark)]'
                      }`}
                    >
                      {c.shortName}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label htmlFor="sup-products" className="mb-1.5 block text-xs font-medium text-[var(--muted)]">
                Products or machines <span className="text-[var(--danger)]">*</span>
              </label>
              <textarea
                id="sup-products"
                rows={3}
                value={products}
                onChange={(e) => setProducts(e.target.value)}
                placeholder="List key items, machine types, grades, or materials handled"
                className={inputCls}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="sup-cap" className="mb-1.5 block text-xs font-medium text-[var(--muted)]">
                  Monthly capacity (optional)
                </label>
                <input
                  id="sup-cap"
                  type="text"
                  value={capacity}
                  onChange={(e) => setCapacity(e.target.value)}
                  placeholder="e.g. units / MT per month"
                  className={inputCls}
                />
              </div>
              <div>
                <label htmlFor="sup-gst" className="mb-1.5 block text-xs font-medium text-[var(--muted)]">
                  GSTIN (optional)
                </label>
                <input
                  id="sup-gst"
                  type="text"
                  maxLength={15}
                  value={gstin}
                  onChange={(e) => setGstin(e.target.value.toUpperCase().replace(/[^0-9A-Z]/g, ''))}
                  placeholder="22AAAAA0000A1Z5"
                  className={`${inputCls} font-mono-num uppercase`}
                />
              </div>
            </div>

            <CommonLeadFields idPrefix="sup" value={contact} onChange={setContact} />

            <label className="flex items-start gap-2.5 text-xs text-[var(--muted)]">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[#1CB3A4]"
              />
              <span>
                I consent to Veersourcing storing these details to review supplier onboarding, in accordance with the{' '}
                <button
                  type="button"
                  onClick={onOpenPrivacy}
                  className="text-[var(--accent)] underline underline-offset-2"
                >
                  Privacy Policy
                </button>
                .
              </span>
            </label>

            {errorMsg && (
              <p role="alert" className="text-sm font-medium text-[var(--danger)]">
                {errorMsg}
              </p>
            )}

            <div className="flex items-center justify-end gap-3 border-t border-[var(--border)] pt-4">
              <button
                type="button"
                onClick={resetAndClose}
                className="min-h-[44px] rounded-full border border-[var(--border)] px-5 text-sm font-medium text-[var(--text)]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[var(--accent)] px-6 text-sm font-semibold text-[var(--accent-ink)] disabled:opacity-60"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                Submit application
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
