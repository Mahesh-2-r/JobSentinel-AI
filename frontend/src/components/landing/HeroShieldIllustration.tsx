import { FileSearch, Fingerprint, Lock, ShieldCheck } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { InfraredScanLine } from '@/components/motion/MotionPrimitives';

const INDICATORS = [
  {
    title: 'Job Description Analysis',
    detail: 'Pattern & wording signals',
    icon: FileSearch,
    accent: 'emerald' as const,
  },
  {
    title: 'Recruiter Identity Signals',
    detail: 'Email & domain cues',
    icon: Fingerprint,
    accent: 'navy' as const,
  },
  {
    title: 'Applicant Privacy Protection',
    detail: 'Early PII & fee warnings',
    icon: Lock,
    accent: 'emerald' as const,
  },
];

export function HeroShieldIllustration() {
  const prefersReduced = useReducedMotion();

  return (
    <div className="relative mx-auto w-full max-w-[560px] select-none">
      {/* Soft emerald & navy ambient glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-6 rounded-full bg-radial from-[#1F7A63]/16 via-[#1F7A63]/5 to-transparent blur-2xl dark:from-[#2FA889]/20 dark:via-[#1F7A63]/8"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-8 -right-6 h-56 w-56 rounded-full bg-radial from-[#081C2D]/14 to-transparent blur-2xl dark:from-[#66D1B6]/15"
      />

      <motion.div
        initial={prefersReduced ? false : { opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={prefersReduced ? { duration: 0 } : { duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        className="relative rounded-3xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-6 sm:p-8 lg:p-10 shadow-[var(--shadow-elevated)]"
      >
        {/* Layered Concentric Shield Stage */}
        <div className="relative flex aspect-[4/3] max-h-[320px] w-full items-center justify-center overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-bg)]">
          {/* Subtle grid backdrop */}
          <div aria-hidden="true" className="absolute inset-0 sentinel-grid opacity-75" />

          {/* Subtle emerald telemetry scan sweep */}
          <InfraredScanLine durationSec={3.6} />

          {/* Outer orbital ring */}
          <motion.div
            aria-hidden="true"
            animate={prefersReduced ? undefined : { rotate: 360 }}
            transition={
              prefersReduced
                ? undefined
                : { duration: 48, repeat: Infinity, ease: 'linear' }
            }
            className="absolute h-64 w-64 sm:h-72 sm:w-72 rounded-full border border-dashed border-[var(--emerald)]/30"
          />

          {/* Middle concentric ring */}
          <motion.div
            aria-hidden="true"
            animate={
              prefersReduced
                ? undefined
                : { scale: [1, 1.035, 1], opacity: [0.55, 0.85, 0.55] }
            }
            transition={
              prefersReduced
                ? undefined
                : { duration: 5.5, repeat: Infinity, ease: 'easeInOut' }
            }
            className="absolute h-48 w-48 sm:h-56 sm:w-56 rounded-full border border-[var(--emerald)]/25 bg-[var(--emerald)]/[0.045]"
          />

          {/* Inner navy/emerald ring */}
          <div
            aria-hidden="true"
            className="absolute h-36 w-36 sm:h-40 sm:w-40 rounded-full border border-[#081C2D]/20 bg-[#081C2D]/[0.035] dark:border-[#66D1B6]/25 dark:bg-[#1F7A63]/[0.07]"
          />

          {/* Central Shield Illustration */}
          <motion.div
            animate={prefersReduced ? undefined : { y: [0, -4, 0] }}
            transition={
              prefersReduced
                ? undefined
                : { duration: 4.5, repeat: Infinity, ease: 'easeInOut' }
            }
            className="relative z-10 flex h-24 w-24 sm:h-28 sm:w-28 items-center justify-center rounded-2xl border border-[var(--status-low-border)] bg-[var(--surface-card)] shadow-[0_14px_34px_-12px_rgba(31,122,99,0.34)]"
          >
            <svg
              viewBox="0 0 64 64"
              fill="none"
              aria-hidden="true"
              className="h-14 w-14 sm:h-16 sm:w-16"
            >
              <defs>
                <linearGradient id="heroShieldGrad" x1="12" y1="8" x2="52" y2="56" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#1F7A63" stopOpacity="0.25" />
                  <stop offset="100%" stopColor="#081C2D" stopOpacity="0.18" />
                </linearGradient>
              </defs>
              <path
                d="M32 6L11 15V31C11 44.5 20 55.5 32 59C44 55.5 53 44.5 53 31V15L32 6Z"
                fill="url(#heroShieldGrad)"
                stroke="#1F7A63"
                className="dark:stroke-[#66D1B6]"
                strokeWidth="2.8"
                strokeLinejoin="round"
              />
              <path
                d="M23 32.5L29 38.5L42 25"
                stroke="#081C2D"
                className="dark:stroke-[#66D1B6]"
                strokeWidth="3.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>

            {/* Small corner accent badge */}
            <div
              aria-hidden="true"
              className="absolute -top-2.5 -right-2.5 flex h-8 w-8 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--navy)] text-[#66D1B6] shadow-sm"
            >
              <ShieldCheck className="h-4 w-4" />
            </div>
          </motion.div>
        </div>

        {/* Three Compact Feature Indicators */}
        <ul className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {INDICATORS.map((item) => {
            const Icon = item.icon;
            const isNavy = item.accent === 'navy';
            return (
              <li
                key={item.title}
                className="flex items-start gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-3.5 transition-[transform,border-color,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-[var(--border-strong)] hover:shadow-[var(--shadow-card)] motion-reduce:hover:translate-y-0"
              >
                <span
                  aria-hidden="true"
                  className={
                    isNavy
                      ? 'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#081C2D]/8 text-[#081C2D] dark:bg-white/10 dark:text-[#F5F7FA]'
                      : 'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--emerald-soft)] text-[var(--emerald)] dark:text-[#66D1B6]'
                  }
                >
                  <Icon className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-semibold leading-snug text-[var(--text-primary)]">
                    {item.title}
                  </p>
                  <p className="mt-0.5 text-[11px] leading-snug text-[var(--text-muted)]">
                    {item.detail}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      </motion.div>
    </div>
  );
}
