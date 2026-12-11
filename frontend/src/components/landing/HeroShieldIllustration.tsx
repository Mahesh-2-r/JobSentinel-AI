import { FileSearch, Fingerprint, Lock, ShieldCheck } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';

const INDICATORS = [
  {
    title: 'Job Description Analysis',
    detail: 'Pattern & wording signals',
    icon: FileSearch,
    accent: 'blue' as const,
  },
  {
    title: 'Recruiter Identity Signals',
    detail: 'Email & domain cues',
    icon: Fingerprint,
    accent: 'teal' as const,
  },
  {
    title: 'Applicant Privacy Protection',
    detail: 'Early PII & fee warnings',
    icon: Lock,
    accent: 'blue' as const,
  },
];

export function HeroShieldIllustration() {
  const prefersReduced = useReducedMotion();

  return (
    <div className="relative mx-auto w-full max-w-[560px] select-none">
      {/* Soft blue & teal ambient glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-6 rounded-full bg-radial from-[#2563EB]/16 via-[#2563EB]/5 to-transparent blur-2xl dark:from-[#3B82F6]/22 dark:via-[#2563EB]/8"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-8 -right-6 h-56 w-56 rounded-full bg-radial from-[#0F766E]/14 to-transparent blur-2xl dark:from-[#14B8A6]/18"
      />

      <motion.div
        initial={prefersReduced ? false : { opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={prefersReduced ? { duration: 0 } : { duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        className="relative rounded-3xl border border-[#E2E8F0] bg-gradient-to-b from-[#FFFFFF] to-[#F8FAFC] p-6 sm:p-8 lg:p-10 shadow-[0_20px_50px_-24px_rgba(17,24,39,0.16)] dark:border-[#1E293B] dark:from-[#111C33] dark:to-[#0B1120] dark:shadow-[0_24px_60px_-24px_rgba(0,0,0,0.65)]"
      >
        {/* Layered Concentric Shield Stage */}
        <div className="relative flex aspect-[4/3] max-h-[320px] w-full items-center justify-center overflow-hidden rounded-2xl border border-[#E2E8F0]/80 bg-[#F8FAFC]/80 dark:border-[#1E293B] dark:bg-[#090E1A]/80">
          {/* Subtle grid backdrop */}
          <div aria-hidden="true" className="absolute inset-0 sentinel-grid opacity-70" />

          {/* Outer orbital ring */}
          <motion.div
            aria-hidden="true"
            animate={prefersReduced ? undefined : { rotate: 360 }}
            transition={
              prefersReduced
                ? undefined
                : { duration: 48, repeat: Infinity, ease: 'linear' }
            }
            className="absolute h-64 w-64 sm:h-72 sm:w-72 rounded-full border border-dashed border-[#2563EB]/25 dark:border-[#60A5FA]/25"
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
            className="absolute h-48 w-48 sm:h-56 sm:w-56 rounded-full border border-[#2563EB]/20 bg-[#2563EB]/[0.04] dark:border-[#60A5FA]/25 dark:bg-[#3B82F6]/[0.07]"
          />

          {/* Inner teal ring */}
          <div
            aria-hidden="true"
            className="absolute h-36 w-36 sm:h-40 sm:w-40 rounded-full border border-[#0F766E]/25 bg-[#0F766E]/[0.04] dark:border-[#2DD4BF]/25 dark:bg-[#14B8A6]/[0.06]"
          />

          {/* Central Shield Illustration */}
          <motion.div
            animate={prefersReduced ? undefined : { y: [0, -4, 0] }}
            transition={
              prefersReduced
                ? undefined
                : { duration: 4.5, repeat: Infinity, ease: 'easeInOut' }
            }
            className="relative z-10 flex h-24 w-24 sm:h-28 sm:w-28 items-center justify-center rounded-2xl border border-[#BFDBFE] bg-white shadow-[0_14px_34px_-12px_rgba(37,99,235,0.35)] dark:border-[#3B82F6]/40 dark:bg-[#111C33] dark:shadow-[0_14px_34px_-12px_rgba(37,99,235,0.5)]"
          >
            <svg
              viewBox="0 0 64 64"
              fill="none"
              aria-hidden="true"
              className="h-14 w-14 sm:h-16 sm:w-16"
            >
              <defs>
                <linearGradient id="heroShieldGrad" x1="12" y1="8" x2="52" y2="56" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#2563EB" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="#0F766E" stopOpacity="0.18" />
                </linearGradient>
              </defs>
              <path
                d="M32 6L11 15V31C11 44.5 20 55.5 32 59C44 55.5 53 44.5 53 31V15L32 6Z"
                fill="url(#heroShieldGrad)"
                stroke="#2563EB"
                strokeWidth="2.8"
                strokeLinejoin="round"
              />
              <path
                d="M23 32.5L29 38.5L42 25"
                stroke="#0F766E"
                className="dark:stroke-[#2DD4BF]"
                strokeWidth="3.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>

            {/* Small corner accent badge (decorative icon only) */}
            <div
              aria-hidden="true"
              className="absolute -top-2.5 -right-2.5 flex h-8 w-8 items-center justify-center rounded-xl border border-[#E2E8F0] bg-white text-[#2563EB] shadow-sm dark:border-[#334155] dark:bg-[#1E293B] dark:text-[#60A5FA]"
            >
              <ShieldCheck className="h-4 w-4" />
            </div>
          </motion.div>
        </div>

        {/* Three Compact Feature Indicators */}
        <ul className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {INDICATORS.map((item) => {
            const Icon = item.icon;
            const isTeal = item.accent === 'teal';
            return (
              <li
                key={item.title}
                className="flex items-start gap-2.5 rounded-xl border border-[#E2E8F0] bg-white p-3.5 transition-colors hover:border-[#CBD5E1] dark:border-[#1E293B] dark:bg-[#0F172A] dark:hover:border-[#334155]"
              >
                <span
                  aria-hidden="true"
                  className={
                    isTeal
                      ? 'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#F0FDFA] text-[#0F766E] dark:bg-[#14B8A6]/15 dark:text-[#2DD4BF]'
                      : 'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#2563EB] dark:bg-[#2563EB]/20 dark:text-[#60A5FA]'
                  }
                >
                  <Icon className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-semibold leading-snug text-[#111827] dark:text-[#F8FAFC]">
                    {item.title}
                  </p>
                  <p className="mt-0.5 text-[11px] leading-snug text-[#64748B] dark:text-[#94A3B8]">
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

