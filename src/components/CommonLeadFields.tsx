import React from 'react';
import { COUNTRIES } from '../data/sourcingData';

export interface CommonLeadValue {
  name: string;
  phone: string;
  city: string; // stores selected country (kept key name for compatibility)
  otherCity: string; // stores custom country when "Other" is selected
  area: string; // optional city / state / locality
}

interface CommonLeadFieldsProps {
  value: CommonLeadValue;
  onChange: (next: CommonLeadValue) => void;
  idPrefix: string;
  errors?: Partial<Record<'name' | 'phone' | 'city' | 'otherCity', string>>;
}

const inputCls =
  'w-full min-h-[46px] rounded-xl border border-[var(--border)] bg-[var(--input-bg)] px-3.5 py-2.5 text-sm text-[var(--text)] placeholder:text-[var(--muted)]/70 transition-colors focus:border-[var(--accent)] focus:bg-white focus:outline-none';

export const CommonLeadFields: React.FC<CommonLeadFieldsProps> = ({
  value,
  onChange,
  idPrefix,
  errors = {},
}) => {
  const update = <K extends keyof CommonLeadValue>(key: K, val: CommonLeadValue[K]) =>
    onChange({ ...value, [key]: val });

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <div>
        <label htmlFor={`${idPrefix}-name`} className="mb-1.5 block text-xs font-medium text-[var(--muted)]">
          Full name <span className="text-[var(--danger)]">*</span>
        </label>
        <input
          id={`${idPrefix}-name`}
          type="text"
          value={value.name}
          onChange={(e) => update('name', e.target.value)}
          placeholder="Your full name"
          className={`${inputCls} ${errors.name ? 'border-[var(--danger)]' : ''}`}
          autoComplete="name"
        />
        {errors.name && <p className="mt-1 text-xs text-[var(--danger)]">{errors.name}</p>}
      </div>

      <div>
        <label htmlFor={`${idPrefix}-phone`} className="mb-1.5 block text-xs font-medium text-[var(--muted)]">
          10-digit Indian mobile <span className="text-[var(--danger)]">*</span>
        </label>
        <input
          id={`${idPrefix}-phone`}
          type="tel"
          inputMode="numeric"
          maxLength={10}
          value={value.phone}
          onChange={(e) => update('phone', e.target.value.replace(/\D/g, '').slice(0, 10))}
          placeholder="9876543210"
          className={`${inputCls} tabular-nums ${errors.phone ? 'border-[var(--danger)]' : ''}`}
          autoComplete="tel-national"
        />
        {errors.phone && <p className="mt-1 text-xs text-[var(--danger)]">{errors.phone}</p>}
      </div>

      <div>
        <label htmlFor={`${idPrefix}-country`} className="mb-1.5 block text-xs font-medium text-[var(--muted)]">
          Country <span className="text-[var(--danger)]">*</span>
        </label>
        <select
          id={`${idPrefix}-country`}
          value={value.city}
          onChange={(e) => update('city', e.target.value)}
          className={`${inputCls} ${errors.city ? 'border-[var(--danger)]' : ''}`}
          autoComplete="country-name"
        >
          <option value="">Select country</option>
          {COUNTRIES.map((country) => (
            <option key={country} value={country}>
              {country}
            </option>
          ))}
          <option value="Other">Other</option>
        </select>
        {errors.city && <p className="mt-1 text-xs text-[var(--danger)]">{errors.city}</p>}
      </div>

      <div>
        <label htmlFor={`${idPrefix}-area`} className="mb-1.5 block text-xs font-medium text-[var(--muted)]">
          City / area (optional)
        </label>
        <input
          id={`${idPrefix}-area`}
          type="text"
          value={value.area}
          onChange={(e) => update('area', e.target.value)}
          placeholder="City, state, or industrial area"
          className={inputCls}
        />
      </div>

      {value.city === 'Other' && (
        <div className="sm:col-span-2">
          <label htmlFor={`${idPrefix}-other-country`} className="mb-1.5 block text-xs font-medium text-[var(--muted)]">
            Enter your country <span className="text-[var(--danger)]">*</span>
          </label>
          <input
            id={`${idPrefix}-other-country`}
            type="text"
            value={value.otherCity}
            onChange={(e) => update('otherCity', e.target.value)}
            placeholder="Country name"
            className={`${inputCls} ${errors.otherCity ? 'border-[var(--danger)]' : ''}`}
          />
          {errors.otherCity && <p className="mt-1 text-xs text-[var(--danger)]">{errors.otherCity}</p>}
        </div>
      )}
    </div>
  );
};
