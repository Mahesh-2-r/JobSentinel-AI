import React from 'react';
import { motion } from 'motion/react';

/**
 * Vector Cyber-Telemetry Lattice Visual (Midnight / Mint / Electric Lime).
 * Used as a compact decorative signal diagram in auth/CTA contexts without heavy clipart.
 */
export function SculpturalVisual({ className = '' }) {
  return (
    <div
      aria-hidden="true"
      className={`relative select-none pointer-events-none flex items-center justify-center ${className}`}
    >
      <svg viewBox="0 0 320 320" className="w-full h-full">
        <defs>
          <radialGradient id="mintPulseGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#2EF2B8" stopOpacity="0.18" />
            <stop offset="65%" stopColor="#2EF2B8" stopOpacity="0.04" />
            <stop offset="100%" stopColor="#080B0E" stopOpacity="0" />
          </radialGradient>
        </defs>

        <circle cx="160" cy="160" r="150" fill="url(#mintPulseGlow)" />

        <circle cx="160" cy="160" r="126" fill="none" stroke="#8F9FA6" strokeOpacity="0.18" strokeDasharray="3 6" />
        <circle cx="160" cy="160" r="90" fill="none" stroke="#2EF2B8" strokeOpacity="0.28" strokeWidth="1" />
        <circle cx="160" cy="160" r="54" fill="none" stroke="#C8FF3D" strokeOpacity="0.32" strokeWidth="1" />

        <line x1="20" y1="160" x2="300" y2="160" stroke="#8F9FA6" strokeOpacity="0.16" strokeWidth="1" />
        <line x1="160" y1="20" x2="160" y2="300" stroke="#8F9FA6" strokeOpacity="0.16" strokeWidth="1" />

        <motion.circle
          cx="160"
          cy="160"
          r="90"
          fill="none"
          stroke="#2EF2B8"
          strokeOpacity="0.6"
          strokeWidth="1.5"
          strokeDasharray="48 520"
          animate={{ rotate: 360 }}
          transition={{ duration: 14, repeat: Infinity, ease: 'linear' }}
          style={{ transformOrigin: '160px 160px' }}
        />

        <circle cx="222" cy="96" r="4" fill="#C8FF3D" />
        <circle cx="98" cy="212" r="3.5" fill="#FF4D6A" />
        <circle cx="160" cy="160" r="5" fill="#2EF2B8" />
      </svg>
    </div>
  );
}
