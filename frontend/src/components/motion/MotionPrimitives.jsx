import React, { useEffect, useRef, useState } from 'react';
import {
  animate,
  motion,
  useInView,
  useReducedMotion,
  useScroll,
  useTransform,
} from 'motion/react';

export const EDITORIAL_EASE = [0.22, 1, 0.36, 1];
export const CINEMATIC_EASE = [0.16, 1, 0.3, 1];

export const MOTION_SPRING = {
  snappy: { type: 'spring', stiffness: 400, damping: 32, mass: 0.8 },
  gentle: { type: 'spring', stiffness: 260, damping: 28, mass: 0.95 },
};

/**
 * Masked clip-reveal for editorial headlines and key visual anchors.
 */
export function ClipReveal({ children, className = '', delay = 0, duration = 0.6 }) {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.16 }}
        className={className}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <div className={`overflow-hidden ${className}`}>
      <motion.div
        initial={{ opacity: 0, y: '42%' }}
        whileInView={{ opacity: 1, y: '0%' }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration, delay, ease: CINEMATIC_EASE }}
      >
        {children}
      </motion.div>
    </div>
  );
}

/**
 * Controlled vertical scroll parallax wrapper for hero and feature visuals.
 * Disabled automatically under prefers-reduced-motion.
 */
export function ScrollParallax({ children, range = 14, className = '' }) {
  const prefersReduced = useReducedMotion();
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  });
  const y = useTransform(scrollYProgress, [0, 1], [-range, range]);

  return (
    <div ref={ref} className={className}>
      <motion.div style={prefersReduced ? undefined : { y }}>{children}</motion.div>
    </div>
  );
}

/**
 * Viewport-triggered subtle scroll reveal (triggers once).
 * Falls back to opacity-only under prefers-reduced-motion.
 */
export function Reveal({
  children,
  className = '',
  delay = 0,
  y = 26,
  duration = 0.52,
  amount = 0.08,
}) {
  const prefersReduced = useReducedMotion();

  return (
    <motion.div
      initial={{ opacity: 0, y: prefersReduced ? 0 : y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount }}
      transition={{ duration: prefersReduced ? 0.15 : duration, delay, ease: EDITORIAL_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Staggered viewport entrance container (triggers once).
 */
export function StaggerGroup({
  children,
  className = '',
  stagger = 0.075,
  delayChildren = 0.04,
  amount = 0.06,
}) {
  const prefersReduced = useReducedMotion();

  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount }}
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: prefersReduced ? 0 : stagger,
            delayChildren: prefersReduced ? 0 : delayChildren,
          },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({ children, className = '', y = 18 }) {
  const prefersReduced = useReducedMotion();

  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: prefersReduced ? 0 : y },
        visible: {
          opacity: 1,
          y: 0,
          transition: { duration: prefersReduced ? 0.15 : 0.44, ease: EDITORIAL_EASE },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Animated numeric counter that smoothly counts up when entering the viewport
 * and updates smoothly when dashboard data changes. Never fabricates values.
 */
export function AnimatedCounter({ value = 0, suffix = '', format = true, duration = 0.72 }) {
  const prefersReduced = useReducedMotion();
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, amount: 0.2 });
  const numericTarget = Number.isFinite(Number(value)) ? Number(value) : 0;
  const [display, setDisplay] = useState(prefersReduced ? numericTarget : 0);
  const prevTargetRef = useRef(prefersReduced ? numericTarget : 0);

  useEffect(() => {
    if (prefersReduced) {
      setDisplay(numericTarget);
      prevTargetRef.current = numericTarget;
      return;
    }
    if (!inView) return;

    const from = prevTargetRef.current;
    const controls = animate(from, numericTarget, {
      duration,
      ease: EDITORIAL_EASE,
      onUpdate: (latest) => setDisplay(Math.round(latest)),
    });
    prevTargetRef.current = numericTarget;

    return () => controls.stop();
  }, [inView, numericTarget, duration, prefersReduced]);

  const formatted = format ? display.toLocaleString() : String(display);
  return (
    <span ref={ref}>
      {formatted}
      {suffix}
    </span>
  );
}

/**
 * Signature hairline horizontal rule reveal anchored left-to-right.
 */
export function AnimatedSectionRule({ className = '' }) {
  const prefersReduced = useReducedMotion();

  return (
    <motion.div
      initial={{ scaleX: prefersReduced ? 1 : 0, opacity: prefersReduced ? 1 : 0.4 }}
      whileInView={{ scaleX: 1, opacity: 1 }}
      viewport={{ once: true, amount: 0.5 }}
      transition={{ duration: 0.58, ease: CINEMATIC_EASE }}
      style={{ transformOrigin: 'left center' }}
      className={`h-px bg-border ${className}`}
    />
  );
}

/**
 * Stroke-drawn verification SVG checkmark or alert glyph.
 */
export function AnimatedVerdictGlyph({ variant = 'safe', className = 'w-4 h-4' }) {
  const prefersReduced = useReducedMotion();

  if (variant === 'safe') {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <motion.path
          d="M5 12.5L9.5 17L19 7.5"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={{ pathLength: prefersReduced ? 1 : 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.45, ease: EDITORIAL_EASE }}
        />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <motion.path
        d="M12 3L21 19H3L12 3Z"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinejoin="round"
        initial={{ pathLength: prefersReduced ? 1 : 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.48, ease: EDITORIAL_EASE }}
      />
      <motion.path
        d="M12 9.5V13.5M12 16.5H12.01"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
        initial={{ opacity: prefersReduced ? 1 : 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2, duration: 0.2 }}
      />
    </svg>
  );
}
