import React, { useEffect, useState } from 'react';
import { Copy, Check, Loader2, MessageCircle, X } from 'lucide-react';
import { SiteConfig } from '../data/sourcingData';
import {
  composeLocation,
  saveEnquiry,
  validateIndianMobile,
} from '../utils/leadStore';
import { CommonLeadFields, CommonLeadValue } from './CommonLeadFields';

import type { SubmittedRequirementInfo } from './RequirementBuilder';

interface WhatsAppGateModalProps {
  open: boolean;
  categoryContext: string;
  config: SiteConfig;
  prefilledLead?: SubmittedRequirementInfo | null;
  onClose: () => void;
  onSaved?: () => void;
}

/**
 * Hard rule: EVERY WhatsApp button first opens this gate requiring valid
 * name, 10-digit Indian mobile, and location before anything opens.
 * Saves Requirement = "WhatsApp enquiry" (with category if opened from one).
 */
export const WhatsAppGateModal: React.FC<WhatsAppGateModalProps> = ({
  open,
  categoryContext,
  config,
  prefilledLead,
  onClose,
  onSaved,
}) => {
  const [contact, setContact] = useState<CommonLeadValue>({
    name: '',
    phone: '',
    city: '',
    otherCity: '',
    area: '',
  });
  const [errorMsg, setErrorMsg] = useState('');
  const [shake, setShake] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [readyMessage, setReadyMessage] = useState<{ url: string; text: string; hasNumber: boolean } | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (prefilledLead) {
      setReadyMessage({
        url: prefilledLead.waUrl,
        text: prefilledLead.waText,
        hasNumber: Boolean((config.whatsappNumber || '917676873015').replace(/\D/g, '')),
      });
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, prefilledLead, config.whatsappNumber, onClose]);

  if (!open) return null;

  const triggerErr = (msg: string) => {
    setErrorMsg(msg);
    setShake(true);
    setTimeout(() => setShake(false), 380);
  };

  const handleContinue = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setErrorMsg('');

    if (!contact.name.trim()) return triggerErr('Please enter your name.');
    if (!validateIndianMobile(contact.phone)) return triggerErr('Enter a valid 10-digit Indian mobile number.');
    if (!contact.city) return triggerErr('Please select your country.');
    if (contact.city === 'Other' && !contact.otherCity.trim()) return triggerErr('Please enter your country.');

    const loc = composeLocation(contact.city, contact.otherCity, contact.area);
    const reqText = categoryContext ? `WhatsApp enquiry (${categoryContext})` : 'WhatsApp enquiry';
    const waText = `Hello Veersourcing, I am ${contact.name.trim()} from ${loc}. I would like to discuss a ${
      categoryContext ? `${categoryContext} ` : ''
    }sourcing requirement.`;

    const cleanNumber = config.whatsappNumber.replace(/\D/g, '');
    const waUrl = cleanNumber
      ? `https://wa.me/${cleanNumber}?text=${encodeURIComponent(waText)}`
      : `https://wa.me/?text=${encodeURIComponent(waText)}`;

    setSubmitting(true);
    try {
      await saveEnquiry({
        name: contact.name,
        phone: contact.phone,
        location: loc,
        requirement: reqText,
        category: categoryContext || 'Other',
        type: 'Buyer',
      });
      onSaved?.();
      setReadyMessage({ url: waUrl, text: waText, hasNumber: Boolean(cleanNumber) });
    } catch {
      triggerErr('Enquiry already sent. Please wait a moment.');
    } finally {
      setSubmitting(false);
    }
  };

  const copyText = async () => {
    if (!readyMessage) return;
    try {
      await navigator.clipboard.writeText(readyMessage.text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  const resetClose = () => {
    setReadyMessage(null);
    setErrorMsg('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#072826]/55 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="wa-gate-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) resetClose();
      }}
    >
      <div className={`modal-animate w-full max-w-lg rounded-[var(--radius-card)] border border-[var(--border-strong)] bg-[var(--surface)] p-6 shadow-[var(--shadow-soft)] ${shake ? 'animate-shake' : ''}`}>
        <div className="flex items-start justify-between gap-4 border-b border-[var(--border)] pb-4">
          <div>
            <p className="text-xs font-medium text-[var(--accent)]">WhatsApp quick connect</p>
            <h2 id="wa-gate-title" className="font-display mt-1 text-xl font-bold text-[var(--text)]">
              {readyMessage ? 'Ready to send on WhatsApp' : 'Enter contact details first'}
            </h2>
          </div>
          <button
            type="button"
            onClick={resetClose}
            aria-label="Close WhatsApp gate"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border)] text-[var(--text)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {readyMessage ? (
          <div className="mt-5 space-y-4">
            <p className="text-sm text-[var(--muted)]">
              Your details have been saved.{' '}
              {readyMessage.hasNumber
                ? 'Tap below to open WhatsApp with your short summary already filled in.'
                : 'Use the prepared message below or configure the WhatsApp number in Admin.'}
            </p>
            <pre className="whitespace-pre-wrap rounded-xl border border-[var(--border)] bg-[var(--surface-alt)] p-3.5 font-sans text-xs leading-relaxed text-[var(--text)]">
              {readyMessage.text}
            </pre>
            <div className="flex flex-wrap items-center gap-3">
              <a
                href={readyMessage.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-full bg-[var(--accent)] px-5 text-sm font-semibold text-[var(--accent-ink)]"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                Open WhatsApp
              </a>
              <button
                type="button"
                onClick={copyText}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[var(--border-strong)] px-4 text-xs font-semibold text-[var(--text)]"
              >
                {copied ? <Check className="h-4 w-4 text-[var(--success)]" /> : <Copy className="h-4 w-4" />}
                {copied ? 'Copied' : 'Copy text'}
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleContinue} className="mt-5 space-y-4">
            <p className="text-xs text-[var(--muted)]">
              We record your enquiry once before opening WhatsApp so our sourcing team can follow up cleanly.
              {categoryContext ? ` Category: ${categoryContext}.` : ''}
            </p>
            <CommonLeadFields idPrefix="wa" value={contact} onChange={setContact} />
            {errorMsg && (
              <p role="alert" className="text-sm font-medium text-[var(--danger)]">
                {errorMsg}
              </p>
            )}
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={resetClose}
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
                Continue to WhatsApp
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
