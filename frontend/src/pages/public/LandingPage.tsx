import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { MotionConfig, motion, useReducedMotion } from 'motion/react';
import { PublicLayout } from '@/layouts/PublicLayout';
import { ShimmerButton } from '@/components/watermelon/shimmer-button';
import { HeroShieldIllustration } from '@/components/landing/HeroShieldIllustration';
import { LandingBelowFold } from '@/components/landing/LandingBelowFold';

function HeroSection() {
  const prefersReduced = useReducedMotion();

  return (
    <section
      id="home"
      className="landing-section hero-viewport relative flex items-center border-b border-[var(--border-subtle)] bg-[var(--surface-bg)] overflow-x-clip"
    >
      {/* Subtle ambient background accent */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-radial-[at_75%_30%] from-[#2563EB]/[0.06] via-transparent to-transparent dark:from-[#3B82F6]/[0.12]"
      />

      <div className="relative mx-auto w-[92%] max-w-[1600px] py-12 sm:py-16 lg:py-14">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-14">
          {/* Left Column: Focused Hero Copy */}
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={prefersReduced ? { duration: 0 } : { duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-6 space-y-6"
          >
            <p className="text-sm font-semibold tracking-wide text-[#0F766E] dark:text-[#2DD4BF]">
              Every opportunity deserves a closer look.
            </p>

            <h1 className="font-display text-[clamp(2.25rem,1.45rem+2.3vw,3.75rem)] font-extrabold tracking-[-0.03em] leading-[1.08] text-[#111827] dark:text-[#F8FAFC] [text-wrap:balance]">
              Don&apos;t Let Fake Jobs{' '}
              <span className="text-[#2563EB] dark:text-[#60A5FA]">Steal Your Future.</span>
            </h1>

            <p className="max-w-[54ch] text-base sm:text-lg leading-relaxed text-[#64748B] dark:text-[#CBD5E1] [text-wrap:pretty]">
              JobSentinel AI helps you identify suspicious job postings, misleading internships and
              recruitment scams before you share your personal information or apply.
            </p>

            <p className="text-sm sm:text-base font-semibold text-[#111827] dark:text-[#F8FAFC]">
              Understand the risk. Protect your next move.
            </p>

            <div className="pt-2">
              <ShimmerButton asChild variant="primary">
                <Link to="/scan">
                  Scan a Job
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </ShimmerButton>
            </div>
          </motion.div>

          {/* Right Column: Premium Recruitment Protection Illustration */}
          <div className="lg:col-span-6">
            <HeroShieldIllustration />
          </div>
        </div>
      </div>
    </section>
  );
}

export function LandingPage() {
  return (
    <MotionConfig reducedMotion="user">
      <PublicLayout>
        <HeroSection />
        <LandingBelowFold />
      </PublicLayout>
    </MotionConfig>
  );
}
