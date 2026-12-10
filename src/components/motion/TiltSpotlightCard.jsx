import React from 'react';

/**
 * Stable editorial card container with crisp borders and grounded cast shadow.
 * Preserves existing component API without 3D tilt or cursor spotlight gimmicks.
 */
export function TiltSpotlightCard({ children, className = '' }) {
  return (
    <div className={`group relative overflow-hidden ${className}`}>
      <div className="relative z-10 h-full flex flex-col justify-between">{children}</div>
    </div>
  );
}
