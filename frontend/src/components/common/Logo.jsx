import React from 'react';

const SIZES = {
  sm: { box: 'w-7 h-7', svg: 'w-5 h-5', text: 'text-[15px]', sub: 'text-[10px]' },
  md: { box: 'w-8.5 h-8.5', svg: 'w-6 h-6', text: 'text-[17px]', sub: 'text-[10.5px]' },
  lg: { box: 'w-10 h-10', svg: 'w-7 h-7', text: 'text-xl', sub: 'text-xs' },
  xl: { box: 'w-12 h-12', svg: 'w-8 h-8', text: 'text-2xl', sub: 'text-xs' },
};

/**
 * Standalone Geometric Symbol:
 * Architectural chamfered Shield + abstract "S" scan path + Jade Verification Checkmark.
 */
export function LogoMark({ variant = 'auto', size = 'md', className = '' }) {
  const s = SIZES[size] || SIZES.md;

  const isMono = variant === 'mono';
  const palette = {
    auto: {
      container: 'bg-[var(--brand-aubergine)] border border-[var(--brand-champagne)]/35',
      shieldFill: 'var(--brand-aubergine)',
      shieldStroke: 'var(--brand-champagne)',
      sStroke: '#FAF7F2',
      checkStroke: 'var(--brand-jade)',
      nodeFill: 'var(--brand-champagne)',
    },
    primary: {
      container: 'bg-[#4C1D33] border border-[#DFC086]/45',
      shieldFill: '#4C1D33',
      shieldStroke: '#DFC086',
      sStroke: '#FAF6F0',
      checkStroke: '#4DC591',
      nodeFill: '#DFC086',
    },
    light: {
      container: 'bg-[#4C1D33] border border-[#A47936]/40',
      shieldFill: '#4C1D33',
      shieldStroke: '#DFC086',
      sStroke: '#FAF6F0',
      checkStroke: '#4DC591',
      nodeFill: '#DFC086',
    },
    dark: {
      container: 'bg-[#2A1520] border border-[#DFC086]/40',
      shieldFill: '#2A1520',
      shieldStroke: '#DFC086',
      sStroke: '#F5F1EB',
      checkStroke: '#4DC591',
      nodeFill: '#DFC086',
    },
    mono: {
      container: 'bg-transparent border border-current/35',
      shieldFill: 'currentColor',
      shieldStroke: 'currentColor',
      sStroke: 'currentColor',
      checkStroke: 'currentColor',
      nodeFill: 'currentColor',
    },
  };

  const p = palette[variant] || palette.auto;

  return (
    <div
      className={`${s.box} relative flex items-center justify-center rounded-md shrink-0 transition-colors ${p.container} ${className}`}
    >
      <svg
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={s.svg}
        aria-hidden="true"
      >
        {/* Chamfered Cybersecurity Shield Silhouette */}
        <path
          d="M16 3L26.5 6.9V15.1C26.5 21.8 22 26.8 16 29C10 26.8 5.5 21.8 5.5 15.1V6.9L16 3Z"
          fill={p.shieldFill}
          fillOpacity={isMono ? '0.12' : '0.9'}
          stroke={p.shieldStroke}
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        {/* Abstract Continuous 'S' Scan Ribbon */}
        <path
          d="M19.5 10.3H13.6C12.1 10.3 10.9 11.4 10.9 12.8C10.9 14.2 12.1 15.2 13.6 15.2H18.4C19.9 15.2 21.1 16.3 21.1 17.7C21.1 19.1 19.9 20.2 18.4 20.2H14.4"
          stroke={p.sStroke}
          strokeWidth="1.95"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Integrated Verification Checkmark & Detection Node */}
        <path
          d="M13 21.1L15.6 23.6L21.6 17.3"
          stroke={p.checkStroke}
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="19.8" cy="10.3" r="1.25" fill={p.nodeFill} />
      </svg>
    </div>
  );
}

/**
 * Full ScamShield AI Brand Logo (Symbol + Wordmark + Optional Tagline)
 */
export function Logo({
  size = 'md',
  variant = 'auto',
  markOnly = false,
  showTagline = false,
  className = '',
}) {
  const s = SIZES[size] || SIZES.md;

  const textColors = {
    auto: {
      word: 'text-foreground',
      accent: 'text-[var(--brand-primary)] dark:text-[var(--brand-champagne)]',
      sub: 'text-muted-foreground',
    },
    primary: {
      word: 'text-[#221D20]',
      accent: 'text-[#4C1D33]',
      sub: 'text-[#574E54]',
    },
    light: {
      word: 'text-[#221D20]',
      accent: 'text-[#4C1D33]',
      sub: 'text-[#574E54]',
    },
    dark: {
      word: 'text-[#F5F1EB]',
      accent: 'text-[#DFC086]',
      sub: 'text-[#B5ACB0]',
    },
    mono: {
      word: 'text-current',
      accent: 'text-current opacity-85',
      sub: 'text-current opacity-70',
    },
  };

  const tc = textColors[variant] || textColors.auto;

  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <LogoMark variant={variant} size={size} />
      {!markOnly && (
        <div className="flex flex-col leading-none">
          <span className={`${s.text} font-display font-bold tracking-[-0.02em] ${tc.word}`}>
            ScamShield <span className={tc.accent}>AI</span>
          </span>
          {showTagline && (
            <span className={`${s.sub} ${tc.sub} font-medium mt-0.5`}>
              Recruitment Fraud Defense
            </span>
          )}
        </div>
      )}
    </div>
  );
}
