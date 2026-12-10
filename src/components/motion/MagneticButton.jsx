import React, { useRef } from 'react';
import { motion, useMotionValue, useSpring } from 'motion/react';
import { usePointerCapability } from '../../hooks/usePointerCapability';

/**
 * Restrained pointer-magnetic wrapper for key CTAs.
 * Preserves native click, focus, and keyboard navigation; disabled on touch & reduced motion.
 */
export function MagneticButton({ children, strength = 0.18, className = '' }) {
  const canTrack = usePointerCapability();
  const ref = useRef(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);

  const springX = useSpring(x, { stiffness: 280, damping: 22, mass: 0.38 });
  const springY = useSpring(y, { stiffness: 280, damping: 22, mass: 0.38 });

  const handleMouseMove = (e) => {
    if (!canTrack || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const offsetX = e.clientX - (rect.left + rect.width / 2);
    const offsetY = e.clientY - (rect.top + rect.height / 2);
    x.set(Math.max(-8, Math.min(8, offsetX * strength)));
    y.set(Math.max(-6, Math.min(6, offsetY * strength)));
  };

  const handleMouseLeave = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <motion.div
      ref={ref}
      onPointerMove={handleMouseMove}
      onPointerLeave={handleMouseLeave}
      style={canTrack ? { x: springX, y: springY } : undefined}
      whileTap={{ scale: 0.98 }}
      className={`inline-flex ${className}`}
    >
      {children}
    </motion.div>
  );
}
