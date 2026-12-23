import React from 'react';
import { LOGO_PATH } from '../data/sourcingData';

interface BrandMarkProps {
  compact?: boolean;
  plate?: boolean;
  blendWithBg?: boolean;
  className?: string;
}

/**
 * Renders the exact attached Veersourcing logo image as-is (never redrawn or recoloured).
 * Uses a clean 3:1 aspect window centered on the wordmark + tagline to trim only the
 * blank white top/bottom canvas padding so the logo reads large and crisp.
 */
export const BrandMark: React.FC<BrandMarkProps> = ({
  compact = false,
  plate = false,
  blendWithBg = false,
  className = '',
}) => {
  return (
    <span
      className={`inline-flex items-center justify-center shrink-0 overflow-hidden ${
        compact
          ? 'w-[170px] sm:w-[205px] aspect-[3/1]'
          : 'w-[225px] sm:w-[265px] aspect-[3/1]'
      } ${plate ? 'rounded-xl bg-white px-2' : ''} ${className}`}
    >
      <img
        src={LOGO_PATH}
        alt="Veersourcing — Source. Supply. Succeed"
        className={`h-full w-full object-cover object-[50%_53%] select-none ${
          blendWithBg ? 'mix-blend-multiply' : ''
        }`}
        draggable={false}
      />
    </span>
  );
};

export const SuccessTickSvg: React.FC<{ className?: string }> = ({ className = 'w-12 h-12' }) => (
  <svg viewBox="0 0 52 52" fill="none" className={className} aria-hidden="true">
    <circle cx="26" cy="26" r="23" stroke="#15803D" strokeWidth="2.5" strokeOpacity="0.3" />
    <path
      d="M15 27L22.5 34.5L37 19"
      stroke="#15803D"
      strokeWidth="3.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="tick-draw"
    />
  </svg>
);
