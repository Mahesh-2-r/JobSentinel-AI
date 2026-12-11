import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { MotionConfig, motion, useReducedMotion } from 'motion/react';
import { PublicLayout } from '@/layouts/PublicLayout';
import { ShimmerButton } from '@/components/watermelon/shimmer-button';
import { HeroShieldIllustration } from '@/components/landing/HeroShieldIllustration';
import { LandingBelowFold } from '@/components/landing/LandingBelowFold';
import { AmbientSpotlight, Magnetic } from '@/components/motion/MotionPrimitives';

function HeroSection() {
  const prefersReduced = useReducedMotion();

  return (
    <section
      id="home"
      className="landing-section hero-viewport relative flex items-center border-b border-[var(--border-subtle)] bg-[var(--surface-bg)] overflow-x-clip"
    >
      <AmbientSpotlight className="w-full" size={620} intensity="subtle">
        {/* Subtle ambient background accent */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-radial-[at_75%_30%] from-[#1F7A63]/[0.08] via-transparent to-transparent dark:from-[#2FA889]/[0.14]"
        />

        <div className="site-container relative py-12 sm:py-16 lg:py-20">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Left Column: Focused Hero Copy */}
            <motion.div
              initial={prefersReduced ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={prefersReduced ? { duration: 0 } : { duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="lg:col-span-6 space-y-6"
            >
              <p className="text-sm font-semibold tracking-wide text-[var(--emerald)] dark:text-[#66D1B6]">
                Every opportunity deserves a closer look.
              </p>

              <h1 className="font-display text-[36px] sm:text-[44px] lg:text-[52px] font-extrabold tracking-[-0.025em] leading-[1.08] text-[var(--text-primary)] [text-wrap:balance]">
                Don&apos;t Let Fake Jobs{' '}
                <span className="text-[var(--emerald)] dark:text-[#66D1B6]">Steal Your Future.</span>
              </h1>

              <p className="max-w-[54ch] text-base sm:text-lg leading-relaxed text-[var(--text-secondary)] [text-wrap:pretty]">
                JobSentinel AI helps you identify suspicious job postings, misleading internships and
                recruitment scams before you share your personal information or apply.
              </p>

              <p className="text-sm sm:text-base font-semibold text-[var(--text-primary)]">
                Understand the risk. Protect your next move.
              </p>

              <div className="pt-2">
                <Magnetic>
                  <ShimmerButton asChild variant="primary">
                    <Link to="/scan">
                      Scan a Job
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </Link>
                  </ShimmerButton>
                </Magnetic>
              </div>
            </motion.div>

            {/* Right Column: Premium Recruitment Protection Illustration */}
            <div className="lg:col-span-6">
              <HeroShieldIllustration />
            </div>
          </div>
        </div>
      </AmbientSpotlight>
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
