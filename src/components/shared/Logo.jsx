import React from 'react';

export function Logo({ size = 'md', showTagline = false, className = '' }) {
  const sizes = {
    sm: { box: 'w-7 h-7', text: 'text-[15px]', sub: 'text-[10px]' },
    md: { box: 'w-8 h-8', text: 'text-[17px]', sub: 'text-[11px]' },
    lg: { box: 'w-10 h-10', text: 'text-xl', sub: 'text-xs' },
  };
  const s = sizes[size] || sizes.md;

  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <div
        className={`${s.box} relative flex items-center justify-center rounded-md bg-[#0E1318] border border-[#2EF2B8]/40`}
      >
        <svg
          viewBox="0 0 32 32"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-4.5 h-4.5"
          aria-hidden="true"
        >
          <path
            d="M16 3.5L6.5 7.2V14.7C6.5 21 10.6 26.7 16 28.5C21.4 26.7 25.5 21 25.5 14.7V7.2L16 3.5Z"
            fill="#2EF2B8"
            fillOpacity="0.12"
            stroke="#2EF2B8"
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <path
            d="M11.7 16.1L14.6 19L20.5 13.1"
            stroke="#C8FF3D"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      <div className="flex flex-col leading-none">
        <span className={`${s.text} font-display font-bold tracking-[-0.02em] text-[#F2F6F5]`}>
          ScamShield <span className="text-[#2EF2B8]">AI</span>
        </span>
        {showTagline && (
          <span className={`${s.sub} text-[#8F9FA6] font-medium mt-0.5`}>
            Recruitment Fraud Defense
          </span>
        )}
      </div>
    </div>
  );
}
