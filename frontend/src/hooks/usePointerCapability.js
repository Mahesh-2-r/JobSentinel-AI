import { useEffect, useState } from 'react';

/**
 * Detects whether pointer-reactive desktop enhancements should be enabled.
 * Automatically disables cursor-reactive effects on touch-oriented devices
 * and when the user prefers reduced motion.
 */
export function usePointerCapability() {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;

    const pointerQuery = window.matchMedia('(pointer: fine)');
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

    const update = () => {
      setEnabled(pointerQuery.matches && !motionQuery.matches);
    };

    update();
    pointerQuery.addEventListener?.('change', update);
    motionQuery.addEventListener?.('change', update);

    return () => {
      pointerQuery.removeEventListener?.('change', update);
      motionQuery.removeEventListener?.('change', update);
    };
  }, []);

  return enabled;
}
