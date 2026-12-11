import {
  useEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
} from 'react';
import {
  motion,
  useInView,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  type HTMLMotionProps,
} from 'motion/react';
import { cn } from '@/lib/utils';

export const EASE_EDITORIAL = [0.22, 1, 0.36, 1] as const;

export const SPRING_CRISP = {
  type: 'spring' as const,
  stiffness: 380,
  damping: 32,
  mass: 0.8,
};

export const SPRING_MAGNETIC = {
  stiffness: 260,
  damping: 22,
  mass: 0.6,
};

export function useCoarsePointer(): boolean {
  const [isCoarse, setIsCoarse] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(pointer: coarse)');
    const update = () => setIsCoarse(mq.matches);
    update();
    mq.addEventListener?.('change', update);
    return () => mq.removeEventListener?.('change', update);
  }, []);

  return isCoarse;
}

interface PageTransitionProps {
  children: ReactNode;
  className?: string;
}

/**
 * Smooth 260ms fade + subtle vertical translate for routed page content
 * without unmounting persistent sidebars, headers, or footers.
 */
export function PageTransition({ children, className }: PageTransitionProps) {
  const prefersReduced = useReducedMotion();

  return (
    <motion.div
      initial={prefersReduced ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={
        prefersReduced
          ? { duration: 0 }
          : { duration: 0.26, ease: EASE_EDITORIAL }
      }
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface RevealProps extends HTMLMotionProps<'div'> {
  children: ReactNode;
  delay?: number;
  y?: number;
}

/**
 * Viewport-triggered section/block reveal using GPU transform & opacity only.
 */
export function Reveal({
  children,
  delay = 0,
  y = 14,
  className,
  ...props
}: RevealProps) {
  const prefersReduced = useReducedMotion();

  return (
    <motion.div
      initial={prefersReduced ? false : { opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={
        prefersReduced
          ? { duration: 0 }
          : { duration: 0.34, delay, ease: EASE_EDITORIAL }
      }
      className={className}
      {...props}
    >
      {children}
    </motion.div>
  );
}

interface StaggerItemProps extends HTMLMotionProps<'div'> {
  children: ReactNode;
  index?: number;
  staggerStep?: number;
  baseDelay?: number;
}

export function StaggerItem({
  children,
  index = 0,
  staggerStep = 0.045,
  baseDelay = 0,
  className,
  ...props
}: StaggerItemProps) {
  const prefersReduced = useReducedMotion();

  return (
    <motion.div
      initial={prefersReduced ? false : { opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.08 }}
      transition={
        prefersReduced
          ? { duration: 0 }
          : {
              duration: 0.3,
              delay: baseDelay + Math.min(index, 8) * staggerStep,
              ease: EASE_EDITORIAL,
            }
      }
      className={className}
      {...props}
    >
      {children}
    </motion.div>
  );
}

interface AmbientSpotlightProps {
  children: ReactNode;
  className?: string;
  size?: number;
  intensity?: 'subtle' | 'medium';
}

/**
 * Restrained GPU cursor-following emerald/navy ambient halo for key sections.
 * Automatically disabled on touch devices and when prefers-reduced-motion is active.
 */
export function AmbientSpotlight({
  children,
  className,
  size = 520,
  intensity = 'subtle',
}: AmbientSpotlightProps) {
  const prefersReduced = useReducedMotion();
  const isCoarse = useCoarsePointer();
  const enabled = !prefersReduced && !isCoarse;

  const containerRef = useRef<HTMLDivElement | null>(null);
  const rawX = useMotionValue(-999);
  const rawY = useMotionValue(-999);
  const x = useSpring(rawX, { stiffness: 220, damping: 28, mass: 0.5 });
  const y = useSpring(rawY, { stiffness: 220, damping: 28, mass: 0.5 });
  const opacity = useSpring(0, { stiffness: 200, damping: 26 });

  const alpha = intensity === 'medium' ? 0.11 : 0.075;
  const navyAlpha = intensity === 'medium' ? 0.05 : 0.03;

  const spotlightBg = useMotionTemplate`radial-gradient(${size}px circle at ${x}px ${y}px, rgba(31, 122, 99, ${alpha}), rgba(8, 28, 45, ${navyAlpha}) 48%, transparent 74%)`;

  const handleMouseMove = (e: ReactMouseEvent<HTMLDivElement>) => {
    if (!enabled || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    rawX.set(e.clientX - rect.left);
    rawY.set(e.clientY - rect.top);
    opacity.set(1);
  };

  const handleMouseLeave = () => {
    opacity.set(0);
  };

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={cn('relative', className)}
    >
      {enabled && (
        <motion.div
          aria-hidden="true"
          style={{ background: spotlightBg, opacity }}
          className="pointer-events-none absolute inset-0 z-0 transition-opacity duration-300"
        />
      )}
      <div className="relative z-10">{children}</div>
    </div>
  );
}

interface MagneticProps {
  children: ReactNode;
  className?: string;
  strength?: number;
}

/**
 * Gentle pointer magnetic pull for high-priority CTAs.
 * Automatically disabled on touch devices and prefers-reduced-motion.
 */
export function Magnetic({ children, className, strength = 0.18 }: MagneticProps) {
  const prefersReduced = useReducedMotion();
  const isCoarse = useCoarsePointer();
  const enabled = !prefersReduced && !isCoarse;

  const ref = useRef<HTMLDivElement | null>(null);
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const x = useSpring(rawX, SPRING_MAGNETIC);
  const y = useSpring(rawY, SPRING_MAGNETIC);

  const handleMove = (e: ReactMouseEvent<HTMLDivElement>) => {
    if (!enabled || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const dx = e.clientX - (rect.left + rect.width / 2);
    const dy = e.clientY - (rect.top + rect.height / 2);
    const clamp = (v: number, max: number) => Math.max(-max, Math.min(max, v));
    rawX.set(clamp(dx * strength, 5.5));
    rawY.set(clamp(dy * strength, 4.5));
  };

  const handleLeave = () => {
    rawX.set(0);
    rawY.set(0);
  };

  if (!enabled) {
    return <span className={cn('inline-flex', className)}>{children}</span>;
  }

  return (
    <motion.div
      ref={ref}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      style={{ x, y }}
      className={cn('inline-flex', className)}
    >
      {children}
    </motion.div>
  );
}

interface CountUpNumberProps {
  value: number;
  durationMs?: number;
  className?: string;
}

/**
 * Smooth cubic-out numeric counter synced with genuine loaded metrics.
 * Animates once entering viewport and smoothly updates if backend data resolves later.
 */
export function CountUpNumber({
  value,
  durationMs = 520,
  className,
}: CountUpNumberProps) {
  const prefersReduced = useReducedMotion();
  const spanRef = useRef<HTMLSpanElement | null>(null);
  const inView = useInView(spanRef, { once: true, amount: 0.2 });
  const prevRef = useRef<number>(prefersReduced ? value : 0);
  const [display, setDisplay] = useState<number>(prefersReduced ? value : 0);

  useEffect(() => {
    if (prefersReduced) {
      prevRef.current = value;
      setDisplay(value);
      return;
    }
    if (!inView) return;

    const startVal = prevRef.current;
    const delta = value - startVal;
    if (delta === 0) {
      setDisplay(value);
      return;
    }

    let rafId = 0;
    const t0 = performance.now();

    const tick = (now: number) => {
      const progress = Math.min(1, (now - t0) / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(startVal + delta * eased);
      setDisplay(current);
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        prevRef.current = value;
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [value, inView, durationMs, prefersReduced]);

  return (
    <span ref={spanRef} className={cn('tabular-nums', className)}>
      {display}
    </span>
  );
}

interface InfraredScanLineProps {
  active?: boolean;
  durationSec?: number;
  className?: string;
}

/**
 * Crisp 1px emerald telemetry line for active scan containers.
 */
export function InfraredScanLine({
  active = true,
  durationSec = 3.2,
  className,
}: InfraredScanLineProps) {
  const prefersReduced = useReducedMotion();
  if (!active || prefersReduced) return null;

  return (
    <div
      aria-hidden="true"
      className={cn('pointer-events-none absolute inset-0 overflow-hidden', className)}
    >
      <motion.div
        initial={{ y: '-100%' }}
        animate={{ y: '12%' }}
        transition={{
          duration: durationSec,
          repeat: Infinity,
          ease: 'linear',
        }}
        className="absolute inset-0 flex flex-col justify-end will-change-transform"
      >
        <div
          className="h-12 w-full"
          style={{
            background:
              'linear-gradient(to bottom, transparent, rgba(31, 122, 99, 0.08), rgba(31, 122, 99, 0.22))',
            borderBottom: '1px solid rgba(52, 168, 139, 0.55)',
          }}
        />
      </motion.div>
    </div>
  );
}
