import React from 'react';
import { motion } from 'motion/react';

/**
 * Vector Cyber-Telemetry Lattice Visual (Plum / Champagne / Jade / Coral).
 * Theme-adaptive editorial geometric signal diagram.
 */
export function SculpturalVisual({ className = '' }) {
  return (
    <div
      aria-hidden="true"
      className={`relative select-none pointer-events-none flex items-center justify-center ${className}`}
    >
      <svg viewBox="0 0 320 320" className="w-full h-full">
        <defs>
          <radialGradient id="brandPulseGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="var(--brand-primary)" stopOpacity="0.18" />
            <stop offset="65%" stopColor="var(--brand-secondary)" stopOpacity="0.06" />
            <stop offset="100%" stopColor="var(--bg-canvas)" stopOpacity="0" />
          </radialGradient>
        </defs>

        <circle cx="160" cy="160" r="150" fill="url(#brandPulseGlow)" />

        <circle cx="160" cy="160" r="126" fill="none" stroke="var(--text-secondary)" strokeOpacity="0.22" strokeDasharray="3 6" />
        <circle cx="160" cy="160" r="90" fill="none" stroke="var(--brand-primary)" strokeOpacity="0.34" strokeWidth="1" />
        <circle cx="160" cy="160" r="54" fill="none" stroke="var(--brand-secondary)" strokeOpacity="0.4" strokeWidth="1" />

        <line x1="20" y1="160" x2="300" y2="160" stroke="var(--text-secondary)" strokeOpacity="0.18" strokeWidth="1" />
        <line x1="160" y1="20" x2="160" y2="300" stroke="var(--text-secondary)" strokeOpacity="0.18" strokeWidth="1" />

        <motion.circle
          cx="160"
          cy="160"
          r="90"
          fill="none"
          stroke="var(--brand-primary)"
          strokeOpacity="0.65"
          strokeWidth="1.6"
          strokeDasharray="48 520"
          animate={{ rotate: 360 }}
          transition={{ duration: 14, repeat: Infinity, ease: 'linear' }}
          style={{ transformOrigin: '160px 160px' }}
        />

        <circle cx="222" cy="96" r="4" fill="var(--brand-secondary)" />
        <circle cx="98" cy="212" r="3.5" fill="var(--risk-high)" />
        <circle cx="160" cy="160" r="5" fill="var(--risk-low)" />
      </svg>
    </div>
  );
}
