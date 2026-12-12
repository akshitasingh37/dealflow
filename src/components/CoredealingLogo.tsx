import React from 'react';

interface CoredealingLogoProps {
  size?: number;
  className?: string;
}

/**
 * Bespoke royal geometric emblem for Coredealing:
 * Deep royal navy crest framed in antique gold, uniting interlocking
 * champagne-gold and sapphire-ivory trade arcs at a radiant gold diamond nexus.
 */
export const CoredealingLogo: React.FC<CoredealingLogoProps> = ({
  size = 34,
  className = '',
}) => {
  const uid = React.useId().replace(/:/g, '');

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 44 44"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <defs>
        <linearGradient id={`cd-navy-${uid}`} x1="3" y1="2" x2="41" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1B3A6B" />
          <stop offset="52%" stopColor="#0E2240" />
          <stop offset="100%" stopColor="#08152A" />
        </linearGradient>
        <linearGradient id={`cd-gold-${uid}`} x1="8" y1="6" x2="36" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F4DC9A" />
          <stop offset="50%" stopColor="#CFA044" />
          <stop offset="100%" stopColor="#9A6E1E" />
        </linearGradient>
        <linearGradient id={`cd-ivory-${uid}`} x1="34" y1="12" x2="14" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F7F5F0" />
          <stop offset="55%" stopColor="#CBD8EB" />
          <stop offset="100%" stopColor="#7C9BC4" />
        </linearGradient>
      </defs>

      {/* Outer royal navy faceted crest */}
      <rect x="2" y="2" width="40" height="40" rx="11" fill={`url(#cd-navy-${uid})`} />

      {/* Hairline antique gold inner rim */}
      <rect
        x="2.75"
        y="2.75"
        width="38.5"
        height="38.5"
        rx="10.25"
        stroke={`url(#cd-gold-${uid})`}
        strokeWidth="1.25"
        strokeOpacity="0.9"
      />

      {/* Left interlocking "C" trade arc (Antique Gold) */}
      <path
        d="M23.5 12.2C18.2 11.4 13 15.2 12.3 20.6C11.6 26.2 15.6 31.3 21.2 31.8C23.5 32 25.6 31.3 27.3 30"
        stroke={`url(#cd-gold-${uid})`}
        strokeWidth="2.8"
        strokeLinecap="round"
      />

      {/* Right interlocking reciprocal partner arc (Ivory-Sapphire) */}
      <path
        d="M20.5 31.8C25.8 32.6 31 28.8 31.7 23.4C32.4 17.8 28.4 12.7 22.8 12.2C20.5 12 18.4 12.7 16.7 14"
        stroke={`url(#cd-ivory-${uid})`}
        strokeWidth="2.8"
        strokeLinecap="round"
      />

      {/* Central diamond nexus symbolizing two-way deal alignment */}
      <path
        d="M22 17.2L26.8 22L22 26.8L17.2 22L22 17.2Z"
        fill={`url(#cd-gold-${uid})`}
      />
      <circle cx="22" cy="22" r="1.7" fill="#0E2240" />
    </svg>
  );
};

interface CoredealingBrandProps {
  size?: number;
  textClassName?: string;
  className?: string;
}

export const CoredealingBrand: React.FC<CoredealingBrandProps> = ({
  size = 32,
  textClassName = 'text-xl font-bold tracking-tight font-display text-[#0E2240]',
  className = '',
}) => (
  <span className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 ${className}`}>
    <CoredealingLogo size={size} />
    <span className={textClassName}>Coredealing</span>
  </span>
);
