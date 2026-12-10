import React from 'react';
import { motion, useReducedMotion } from 'motion/react';

export function PageTransition({ children, className = '' }) {
  const prefersReduced = useReducedMotion();

  return (
    <motion.div
      initial={{ opacity: 0, y: prefersReduced ? 0 : 20, scale: prefersReduced ? 1 : 0.988 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: prefersReduced ? 0 : -12, scale: prefersReduced ? 1 : 0.992 }}
      transition={{ duration: prefersReduced ? 0.14 : 0.32, ease: [0.16, 1, 0.3, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
