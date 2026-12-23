import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Copy, Loader2, Mail, MessageCircle } from 'lucide-react';
import {
  COUNTRIES,
  FREQUENCIES,
  SiteConfig,
  SOURCING_CATEGORIES,
  UNITS,
} from '../data/sourcingData';
import {
  composeLocation,
  saveEnquiry,
  validateIndianMobile,
} from '../utils/leadStore';
import { CommonLeadFields, CommonLeadValue } from './CommonLeadFields';
import { SuccessTickSvg } from './BrandMark';
import { Reveal } from './Reveal';

export interface SubmittedRequirementInfo {
  name: string;
  phone: string;
  company: string;
  location: string;
  category: string;
  summary: string;
  waText: string;
  waUrl: string;
}

interface RequirementBuilderProps {
  config: SiteConfig;
  preselectedCategoryId: string | null;
  onOpenWhatsAppGate: (categoryName: string) => void;
  onRequirementSubmitted?: (info: SubmittedRequirementInfo) => void;
  onEnquirySaved?: () => void;
}

const inputCls =
  'w-full min-h-[46px] rounded-xl border border-[var(--border)] bg-[var(--input-bg)] px-3.5 py-2.5 text-sm text-[var(--text)] placeholder:text-[var(--muted)]/70 transition-colors focus:border-[var(--accent)] focus:bg-white focus:outline-none';

export const RequirementBuilder: React.FC<RequirementBuilderProps> = ({
  config,
  preselectedCategoryId,
  onRequirementSubmitted,
  onEnquirySaved,
}) => {
  const [step, setStep] = useState(1);
  const [categoryId, setCategoryId] = useState(SOURCING_CATEGORIES[0].id);
  const [itemFields, setItemFields] = useState<Record<string, string>>({});
  const [quantity, setQuantity] = useState('');
  const [unit, setUnit] = useState(UNITS[0]);
  const [frequency, setFrequency] = useState(FREQUENCIES[0]);
  const [deliveryCity, setDeliveryCity] = useState('');
  const [deliveryOtherCity, setDeliveryOtherCity] = useState('');
  const [requiredBy, setRequiredBy] = useState('');
  const [qualityNotes, setQualityNotes] = useState('');
  const [company, setCompany] = useState('');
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
  const [submittedInfo, setSubmittedInfo] = useState<SubmittedRequirementInfo | null>(null);
  const [copiedWa, setCopiedWa] = useState(false);

  const selectedCategory =
    SOURCING_CATEGORIES.find((c) => c.id === categoryId) || SOURCING_CATEGORIES[0];

  useEffect(() => {
    if (!preselectedCategoryId) return;
    const match = SOURCING_CATEGORIES.find((c) => c.id === preselectedCategoryId);
    if (match) {
      setCategoryId(match.id);
      setItemFields({});
      setSubmittedInfo(null);
      setStep(2);
      setErrorMsg('');
    }
  }, [preselectedCategoryId]);

  const handleCategoryChange = (nextId: string) => {
    if (nextId !== categoryId) {
      setCategoryId(nextId);
      setItemFields({});
    }
  };

  const triggerError = (msg: string) => {
    setErrorMsg(msg);
    setShake(true);
    setTimeout(() => setShake(false), 380);
  };

  const buildCompactSummary = (): string => {
    const details = selectedCategory.builderFields
      .map((f) => {
        const val = (itemFields[f.key] || '').trim();
        return val ? `${f.label}: ${val}` : '';
      })
      .filter(Boolean)
      .join(', ');
    const parts = [`${selectedCategory.shortName} - ${details || 'Item requested'}.`];
    if (quantity.trim()) parts.push(`Qty: ${quantity.trim()} ${unit}, ${frequency.toLowerCase()}.`);
    else parts.push(`Freq: ${frequency.toLowerCase()}.`);
    const deliv = deliveryCity === 'Other' ? deliveryOtherCity.trim() : deliveryCity;
    if (deliv) parts.push(`Deliver: ${deliv}.`);
    if (requiredBy) parts.push(`Need by: ${requiredBy}.`);
    if (qualityNotes.trim()) parts.push(`Notes: ${qualityNotes.trim()}.`);
    return parts.join(' ');
  };

  const buildShortWhatsAppText = (loc: string): string => {
    const details = selectedCategory.builderFields
      .map((f) => {
        const val = (itemFields[f.key] || '').trim();
        return val ? `${f.label}: ${val}` : '';
      })
      .filter(Boolean)
      .join(', ');
    const lines = [
      'Hello Veersourcing,',
      '',
      `Name: ${contact.name.trim()}`,
      `Requirement: ${selectedCategory.shortName}${details ? ` – ${details}` : ''}`,
    ];
    if (quantity.trim()) {
      lines.push(`Qty: ${quantity.trim()} ${unit} (${frequency})`);
    } else {
      lines.push(`Frequency: ${frequency}`);
    }
    const deliv = deliveryCity === 'Other' ? deliveryOtherCity.trim() : deliveryCity;
    lines.push(`Address: ${loc}${deliv && deliv !== loc ? ` (Deliver to: ${deliv})` : ''}`);
    lines.push(`Phone: ${contact.phone.trim()}`);
    if (company.trim()) lines.push(`Company: ${company.trim()}`);
    if (requiredBy) lines.push(`Need by: ${requiredBy}`);
    if (qualityNotes.trim()) lines.push(`Notes: ${qualityNotes.trim()}`);
    return lines.join('\n');
  };

  const goNext = () => {
    setErrorMsg('');
    if (step === 2) {
      const primary = (itemFields[selectedCategory.primaryItemKey] || '').trim();
      if (!primary) {
        triggerError(`Please enter the ${selectedCategory.builderFields[0].label.toLowerCase()}.`);
        return;
      }
    }
    if (step === 4 && deliveryCity === 'Other' && !deliveryOtherCity.trim()) {
      triggerError('Please enter your delivery country.');
      return;
    }
    setStep((s) => Math.min(5, s + 1));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setErrorMsg('');

    if (!contact.name.trim()) {
      triggerError('Please enter your full name.');
      return;
    }
    if (!validateIndianMobile(contact.phone)) {
      triggerError('Please enter a valid 10-digit Indian mobile number.');
      return;
    }
    if (!contact.city) {
      triggerError('Please select your country.');
      return;
    }
    if (contact.city === 'Other' && !contact.otherCity.trim()) {
      triggerError('Please enter your country name.');
      return;
    }

    const location = composeLocation(contact.city, contact.otherCity, contact.area);
    const summary = buildCompactSummary();
    const waText = buildShortWhatsAppText(location);
    const cleanNumber = (config.whatsappNumber || '917676873015').replace(/\D/g, '');
    const waUrl = cleanNumber
      ? `https://wa.me/${cleanNumber}?text=${encodeURIComponent(waText)}`
      : `https://wa.me/?text=${encodeURIComponent(waText)}`;

    setSubmitting(true);
    try {
      const result = await saveEnquiry({
        name: contact.name,
        phone: contact.phone,
        location,
        requirement: summary,
        category: selectedCategory.name,
        company,
        type: 'Buyer',
      });
      if (!result.sentToSheet && result.sheetError) {
        setErrorMsg(`Saved locally, but Google Sheet sync failed: ${result.sheetError}`);
      }
      const info: SubmittedRequirementInfo = {
        name: contact.name.trim(),
        phone: contact.phone.trim(),
        company: company.trim(),
        location,
        category: selectedCategory.name,
        summary,
        waText,
        waUrl,
      };
      setSubmittedInfo(info);
      onRequirementSubmitted?.(info);
      onEnquirySaved?.();
    } catch {
      triggerError('This enquiry was already submitted. Please wait a moment.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyWa = async () => {
    if (!submittedInfo) return;
    try {
      await navigator.clipboard.writeText(submittedInfo.waText);
      setCopiedWa(true);
      setTimeout(() => setCopiedWa(false), 1800);
    } catch {
      // ignore
    }
  };

  const resetBuilder = () => {
    setSubmittedInfo(null);
    setCopiedWa(false);
    setStep(1);
    setItemFields({});
    setQuantity('');
    setQualityNotes('');
    setRequiredBy('');
    setErrorMsg('');
  };

  const stepLabels = ['Category', 'Item details', 'Quantity', 'Delivery', 'Review & submit'];

  return (
    <section id="builder" className="border-b border-[var(--border)] bg-[var(--surface-alt)] py-16 md:py-24">
      <div className="mx-auto max-w-[1040px] px-4 md:px-6">
        <Reveal className="max-w-2xl">
          <p className="text-sm font-semibold text-[var(--accent)]">Requirement Builder</p>
          <h2 className="font-display mt-2 text-2xl font-bold tracking-tight text-[var(--brand-dark)] md:text-4xl">
            Build a structured RFQ in five short steps
          </h2>
          <p className="mt-3 text-sm text-[var(--muted)] md:text-base">
            Fields adapt automatically to your chosen category. No pricing fields, no file uploads on the form—share drawings or BOMs safely right after submitting.
          </p>
        </Reveal>

        <Reveal delayMs={100}>
          <div className="mt-8 overflow-hidden rounded-[var(--radius-card)] border border-[var(--border)] bg-white shadow-[var(--shadow-soft)]">
            {/* Progress header */}
            {!submittedInfo && (
              <div className="border-b border-[var(--border)] bg-[var(--surface-alt)]/50 px-5 py-4 md:px-8">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--muted)]">
                  <span className="font-semibold text-[var(--brand-dark)]">
                    Step {step} of 5 · {stepLabels[step - 1]}
                  </span>
                  <span className="tabular-nums font-medium">{selectedCategory.shortName}</span>
                </div>
                <div className="mt-3 flex gap-1.5" aria-hidden="true">
                  {stepLabels.map((lbl, idx) => (
                    <div
                      key={lbl}
                      className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${
                        idx + 1 <= step ? 'bg-[var(--accent)]' : 'bg-[#0a4b47]/12'
                      }`}
                    />
                  ))}
                </div>
              </div>
            )}

            <div className={`p-5 md:p-8 ${shake ? 'animate-shake' : ''}`}>
              {submittedInfo ? (
                <div className="flex flex-col items-center py-6 text-center tab-fade">
                  <SuccessTickSvg className="h-14 w-14" />
                  <h3 className="font-display mt-4 text-2xl font-bold text-[var(--brand-dark)]">
                    Requirement saved
                  </h3>
                  <p className="mt-2 max-w-lg text-sm text-[var(--muted)]">
                    Your details are already ready below — tap WhatsApp to send this short summary directly without re-entering anything.
                  </p>
                  {errorMsg && (
                    <p role="alert" className="mt-3 max-w-xl rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs text-amber-900">
                      {errorMsg}
                    </p>
                  )}
                  <pre className="mt-5 w-full max-w-xl whitespace-pre-wrap rounded-xl border border-[var(--border)] bg-[var(--surface-alt)] p-4 text-left font-sans text-xs leading-relaxed text-[var(--text)]">
                    {submittedInfo.waText}
                  </pre>
                  <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                    <a
                      href={submittedInfo.waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="vs-btn-motion inline-flex min-h-[46px] items-center gap-2 rounded-full bg-[var(--accent)] px-6 text-sm font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]"
                    >
                      <MessageCircle className="h-4 w-4" aria-hidden="true" />
                      Send on WhatsApp
                    </a>
                    <button
                      type="button"
                      onClick={handleCopyWa}
                      className="vs-btn-motion inline-flex min-h-[46px] items-center gap-2 rounded-full border border-[var(--border-strong)] bg-white px-5 text-sm font-semibold text-[var(--brand-dark)] hover:border-[var(--accent)]"
                    >
                      {copiedWa ? (
                        <Check className="h-4 w-4 text-[var(--success)]" aria-hidden="true" />
                      ) : (
                        <Copy className="h-4 w-4" aria-hidden="true" />
                      )}
                      {copiedWa ? 'Copied' : 'Copy text'}
                    </button>
                    <a
                      href={`mailto:${config.email}?subject=${encodeURIComponent(
                        `Veersourcing RFQ — ${selectedCategory.shortName}`
                      )}&body=${encodeURIComponent(submittedInfo.waText)}`}
                      className="vs-btn-motion inline-flex min-h-[46px] items-center gap-2 rounded-full border border-[var(--border-strong)] bg-white px-5 text-sm font-semibold text-[var(--brand-dark)] hover:border-[var(--accent)]"
                    >
                      <Mail className="h-4 w-4" aria-hidden="true" />
                      Email files
                    </a>
                  </div>
                  <button
                    type="button"
                    onClick={resetBuilder}
                    className="mt-5 text-xs font-medium text-[var(--muted)] underline underline-offset-4 hover:text-[var(--brand-dark)]"
                  >
                    Start another requirement
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit}>
                  {/* Step 1: Category */}
                  {step === 1 && (
                    <div className="tab-fade">
                      <p className="mb-4 text-sm font-semibold text-[var(--brand-dark)]">Choose a sourcing category</p>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        {SOURCING_CATEGORIES.map((cat) => {
                          const active = cat.id === categoryId;
                          return (
                            <button
                              key={cat.id}
                              type="button"
                              onClick={() => handleCategoryChange(cat.id)}
                              className={`vs-btn-motion flex min-h-[56px] flex-col items-start justify-center rounded-xl border px-4 py-3 text-left ${
                                active
                                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--brand-dark)] shadow-sm'
                                  : 'border-[var(--border)] bg-[var(--input-bg)] text-[var(--muted)] hover:border-[var(--border-strong)] hover:text-[var(--brand-dark)]'
                              }`}
                            >
                              <span className="text-sm font-semibold">{cat.name}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Step 2: Dynamic item details */}
                  {step === 2 && (
                    <div className="tab-fade">
                      <p className="mb-4 text-sm font-semibold text-[var(--brand-dark)]">
                        {selectedCategory.name} — item details
                      </p>
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        {selectedCategory.builderFields.map((field) => (
                          <div key={field.key}>
                            <label
                              htmlFor={`rb-${field.key}`}
                              className="mb-1.5 block text-xs font-medium text-[var(--muted)]"
                            >
                              {field.label}{' '}
                              {field.required && <span className="text-[var(--danger)]">*</span>}
                            </label>
                            {field.type === 'select' ? (
                              <select
                                id={`rb-${field.key}`}
                                value={itemFields[field.key] || ''}
                                onChange={(e) =>
                                  setItemFields((prev) => ({ ...prev, [field.key]: e.target.value }))
                                }
                                className={inputCls}
                              >
                                <option value="">Select option</option>
                                {(field.options || []).map((opt) => (
                                  <option key={opt} value={opt}>
                                    {opt}
                                  </option>
                                ))}
                              </select>
                            ) : (
                              <input
                                id={`rb-${field.key}`}
                                type="text"
                                value={itemFields[field.key] || ''}
                                onChange={(e) =>
                                  setItemFields((prev) => ({ ...prev, [field.key]: e.target.value }))
                                }
                                placeholder={field.placeholder}
                                className={inputCls}
                              />
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Step 3: Quantity, unit, frequency */}
                  {step === 3 && (
                    <div className="tab-fade grid grid-cols-1 gap-4 sm:grid-cols-3">
                      <div>
                        <label htmlFor="rb-qty" className="mb-1.5 block text-xs font-medium text-[var(--muted)]">
                          Quantity (optional)
                        </label>
                        <input
                          id="rb-qty"
                          type="text"
                          inputMode="decimal"
                          value={quantity}
                          onChange={(e) => setQuantity(e.target.value)}
                          placeholder="e.g. 500"
                          className={`${inputCls} tabular-nums`}
                        />
                      </div>
                      <div>
                        <label htmlFor="rb-unit" className="mb-1.5 block text-xs font-medium text-[var(--muted)]">
                          Unit
                        </label>
                        <select
                          id="rb-unit"
                          value={unit}
                          onChange={(e) => setUnit(e.target.value)}
                          className={inputCls}
                        >
                          {UNITS.map((u) => (
                            <option key={u} value={u}>
                              {u}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label htmlFor="rb-freq" className="mb-1.5 block text-xs font-medium text-[var(--muted)]">
                          Frequency
                        </label>
                        <select
                          id="rb-freq"
                          value={frequency}
                          onChange={(e) => setFrequency(e.target.value)}
                          className={inputCls}
                        >
                          {FREQUENCIES.map((f) => (
                            <option key={f} value={f}>
                              {f}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  )}

                  {/* Step 4: Delivery, date, quality/packing notes */}
                  {step === 4 && (
                    <div className="tab-fade grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label htmlFor="rb-deliv-country" className="mb-1.5 block text-xs font-medium text-[var(--muted)]">
                          Delivery country
                        </label>
                        <select
                          id="rb-deliv-country"
                          value={deliveryCity}
                          onChange={(e) => setDeliveryCity(e.target.value)}
                          className={inputCls}
                        >
                          <option value="">Select delivery country</option>
                          {COUNTRIES.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                          <option value="Other">Other</option>
                        </select>
                      </div>
                      <div>
                        <label htmlFor="rb-date" className="mb-1.5 block text-xs font-medium text-[var(--muted)]">
                          Required-by date (optional)
                        </label>
                        <input
                          id="rb-date"
                          type="date"
                          value={requiredBy}
                          onChange={(e) => setRequiredBy(e.target.value)}
                          className={inputCls}
                        />
                      </div>
                      {deliveryCity === 'Other' && (
                        <div className="sm:col-span-2">
                          <label htmlFor="rb-deliv-other" className="mb-1.5 block text-xs font-medium text-[var(--muted)]">
                            Other delivery country <span className="text-[var(--danger)]">*</span>
                          </label>
                          <input
                            id="rb-deliv-other"
                            type="text"
                            value={deliveryOtherCity}
                            onChange={(e) => setDeliveryOtherCity(e.target.value)}
                            placeholder="Enter country name"
                            className={inputCls}
                          />
                        </div>
                      )}
                      <div className="sm:col-span-2">
                        <label htmlFor="rb-notes" className="mb-1.5 block text-xs font-medium text-[var(--muted)]">
                          Quality or packing needs (optional)
                        </label>
                        <textarea
                          id="rb-notes"
                          rows={3}
                          value={qualityNotes}
                          onChange={(e) => setQualityNotes(e.target.value)}
                          placeholder="Inspection preferences, export/pallet packing, or compliance notes"
                          className={inputCls}
                        />
                      </div>
                    </div>
                  )}

                  {/* Step 5: Summary + Contact details */}
                  {step === 5 && (
                    <div className="tab-fade space-y-6">
                      <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-alt)] p-4">
                        <p className="text-xs font-semibold text-[var(--accent)]">Compact RFQ summary</p>
                        <p className="mt-1.5 text-sm leading-relaxed text-[var(--text)]">
                          {buildCompactSummary()}
                        </p>
                      </div>
                      <div>
                        <label htmlFor="rb-company" className="mb-1.5 block text-xs font-medium text-[var(--muted)]">
                          Company name (optional)
                        </label>
                        <input
                          id="rb-company"
                          type="text"
                          value={company}
                          onChange={(e) => setCompany(e.target.value)}
                          placeholder="Your business or plant name"
                          className={inputCls}
                        />
                      </div>
                      <CommonLeadFields
                        idPrefix="rb"
                        value={contact}
                        onChange={setContact}
                      />
                    </div>
                  )}

                  {errorMsg && (
                    <p role="alert" className="mt-4 text-sm font-medium text-[var(--danger)]">
                      {errorMsg}
                    </p>
                  )}

                  {/* Navigation buttons */}
                  <div className="mt-7 flex items-center justify-between gap-3 border-t border-[var(--border)] pt-5">
                    <button
                      type="button"
                      onClick={() => {
                        setErrorMsg('');
                        setStep((s) => Math.max(1, s - 1));
                      }}
                      disabled={step === 1 || submitting}
                      className="vs-btn-motion inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[var(--border-strong)] bg-white px-5 text-sm font-medium text-[var(--brand-dark)] disabled:opacity-35"
                    >
                      <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                      Back
                    </button>

                    {step < 5 ? (
                      <button
                        type="button"
                        onClick={goNext}
                        className="vs-btn-motion inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[var(--accent)] px-6 text-sm font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]"
                      >
                        Next step
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </button>
                    ) : (
                      <button
                        type="submit"
                        disabled={submitting}
                        className="vs-btn-motion inline-flex min-h-[46px] items-center gap-2 rounded-full bg-[var(--accent)] px-7 text-sm font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] disabled:opacity-60"
                      >
                        {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                        Submit requirement
                      </button>
                    )}
                  </div>
                </form>
              )}
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
};
