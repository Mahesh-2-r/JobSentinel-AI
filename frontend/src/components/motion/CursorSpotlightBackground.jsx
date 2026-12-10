import React, { useEffect } from 'react';
import { motion, useMotionTemplate, useMotionValue, useSpring } from 'motion/react';
import { usePointerCapability } from '@/hooks/usePointerCapability';

/**
 * Editorial Cybersecurity Backdrop:
 * - Adaptive warm ivory (#FAF7F2) / deep charcoal (#121114) canvas with subtle coordinate dots
 * - Pointer-responsive plum/champagne hairline grid reveal on fine-pointer desktop
 * - Automatically static on touch devices and when prefers-reduced-motion is enabled
 */
export function CursorSpotlightBackground({ className = '', showGrid = true }) {
  const canTrackPointer = usePointerCapability();
  const mouseX = useMotionValue(-999);
  const mouseY = useMotionValue(-999);

  const springX = useSpring(mouseX, { stiffness: 180, damping: 28, mass: 0.4 });
  const springY = useSpring(mouseY, { stiffness: 180, damping: 28, mass: 0.4 });

  useEffect(() => {
    if (!canTrackPointer) return;

    let rafId = null;
    let latestX = -999;
    let latestY = -999;

    const handleMove = (e) => {
      latestX = e.clientX;
      latestY = e.clientY;
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        mouseX.set(latestX);
        mouseY.set(latestY);
        rafId = null;
      });
    };

    window.addEventListener('pointermove', handleMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', handleMove);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [canTrackPointer, mouseX, mouseY]);

  const spotlight = useMotionTemplate`radial-gradient(520px circle at ${springX}px ${springY}px, var(--spotlight-primary), var(--spotlight-secondary) 45%, transparent 74%)`;
  const gridMask = useMotionTemplate`radial-gradient(280px circle at ${springX}px ${springY}px, black 0%, transparent 78%)`;

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-0 pointer-events-none overflow-hidden select-none bg-background ${className}`}
    >
      {/* Subtle coordinate dot matrix */}
      <div className="absolute inset-0 signal-dots opacity-45" />

      {/* Subtle top ambient radial horizon */}
      <div
        className="absolute inset-x-0 top-0 h-[420px]"
        style={{
          background:
            'radial-gradient(75% 65% at 50% 0%, var(--spotlight-primary) 0%, transparent 100%)',
        }}
      />

      {/* Pointer-responsive grid reveal (desktop fine pointer only) */}
      {canTrackPointer && (
        <>
          <motion.div className="absolute inset-0" style={{ background: spotlight }} />
          {showGrid && (
            <motion.div
              className="absolute inset-0 signal-grid"
              style={{
                WebkitMaskImage: gridMask,
                maskImage: gridMask,
              }}
            />
          )}
        </>
      )}
    </div>
  );
}
