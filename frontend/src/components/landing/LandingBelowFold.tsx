import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  BrainCircuit,
  FileSearch,
  Flag,
  Gauge,
  GraduationCap,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { MotionConfig, motion, useReducedMotion } from 'motion/react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { RiskBadge } from '@/components/common/RiskBadge';
import { ShimmerButton } from '@/components/watermelon/shimmer-button';
import { getLandingContent } from '@/services/landing.service';

const {
  howItWorksSteps: HOW_IT_WORKS_STEPS,
  features: LANDING_FEATURES,
  safetyRedFlags: SAFETY_RED_FLAGS,
  trustPillars: TRUST_PILLARS,
} = getLandingContent();

const FEATURE_ICONS = {
  'ai-detection': BrainCircuit,
  'internship-id': GraduationCap,
  'pattern-detection': FileSearch,
  'risk-assessment': Gauge,
  'explainable-results': Sparkles,
  'scam-reporting': Flag,
};

function LandingBelowFoldInner() {
  const prefersReduced = useReducedMotion();

  return (
    <>
      {/* 2. TRUST AND VALUE SECTION */}
      <section id="about" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <div className="max-w-2xl space-y-3 mb-10">
          <Badge variant="neutral" className="font-mono uppercase tracking-wider text-[11px]">
            Trust &amp; Value
          </Badge>
          <h2 className="text-3xl font-bold tracking-tight text-[#101B36] sm:text-4xl">
            Your Career. Your Safety. Our Priority.
          </h2>
          <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
            Built for students and early-career applicants navigating online job boards, campus
            forwards, and unsolicited recruiter outreach.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {TRUST_PILLARS.map((pillar, index) => (
            <Card
              key={pillar.title}
              className="h-full p-6 flex flex-col justify-between gap-4 transition-[transform,border-color] duration-150 hover:-translate-y-1 hover:border-[#CBD5E1] motion-reduce:transform-none"
            >
              <div className="space-y-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#EEF3FF] text-[#315EF5] font-mono text-xs font-bold">
                  0{index + 1}
                </div>
                <h3 className="text-base font-bold text-[#101B36] leading-snug">
                  {pillar.title}
                </h3>
                <p className="text-sm leading-relaxed text-[#475569]">{pillar.description}</p>
              </div>
            </Card>
          ))}
        </div>
      </section>

      {/* 3. FEATURES SECTION — Staggered reveal on first scroll + clear hover lift */}
      <section id="features" className="border-y border-[#E2E8F0] bg-white">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between mb-12">
            <div className="max-w-2xl space-y-3">
              <Badge variant="primary" className="font-mono uppercase tracking-wider text-[11px]">
                Core Capabilities
              </Badge>
              <h2 className="text-3xl font-bold tracking-tight text-[#101B36] sm:text-4xl">
                Designed to Catch Recruitment Red Flags Early
              </h2>
            </div>
            <Button asChild variant="secondary">
              <Link to="/scan">
                Open Job Scanner
                <ArrowRight className="w-4 h-4" />
              </Link>
            </Button>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {LANDING_FEATURES.map((feat, idx) => {
              const Icon = FEATURE_ICONS[feat.id as keyof typeof FEATURE_ICONS] ?? ShieldCheck;
              return (
                <motion.div
                  key={feat.id}
                  initial={prefersReduced ? false : { opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={
                    prefersReduced
                      ? { duration: 0 }
                      : { duration: 0.35, delay: idx * 0.08, ease: [0.22, 1, 0.36, 1] }
                  }
                >
                  <Card className="group h-full p-6 space-y-4 transition-[transform,border-color] duration-200 ease-out hover:-translate-y-1.5 hover:border-[#315EF5]/50 motion-reduce:transform-none">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#101B36] text-white transition-transform duration-200 group-hover:scale-105 motion-reduce:transform-none">
                      <Icon className="w-5 h-5 text-[#93C5FD]" />
                    </div>
                    <div className="space-y-2">
                      <h3 className="text-lg font-bold text-[#101B36]">{feat.title}</h3>
                      <p className="text-sm leading-relaxed text-[#475569]">{feat.description}</p>
                    </div>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. HOW IT WORKS SECTION — Step-by-step progressive fill line */}
      <section id="how-it-works" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <div className="text-center max-w-2xl mx-auto space-y-3 mb-10">
          <Badge variant="neutral" className="font-mono uppercase tracking-wider text-[11px]">
            Workflow
          </Badge>
          <h2 className="text-3xl font-bold tracking-tight text-[#101B36] sm:text-4xl">
            How JobSentinel AI Works
          </h2>
          <p className="text-sm sm:text-base text-[#475569]">
            Four structured steps from pasting an opportunity to verifying its warning signs.
          </p>
        </div>

        {/* Step-by-step progress line (pure scaleX transform, plays once on scroll) */}
        <div className="mb-8 px-1 lg:px-10">
          <div className="mb-2 flex items-center justify-between font-mono text-[11px] font-semibold text-[#64748B]">
            <span>Step 01 · Submit</span>
            <span className="hidden sm:inline">Step 02 · Analyse</span>
            <span className="hidden sm:inline">Step 03 · Review</span>
            <span>Step 04 · Decide</span>
          </div>
          <div className="relative h-2 w-full overflow-hidden rounded-full bg-[#E2E8F0]">
            <motion.div
              initial={{ scaleX: prefersReduced ? 1 : 0 }}
              whileInView={{ scaleX: prefersReduced ? 1 : [0, 0.25, 0.5, 0.75, 1] }}
              viewport={{ once: true, amount: 0.35 }}
              transition={
                prefersReduced
                  ? { duration: 0 }
                  : {
                      duration: 1.3,
                      times: [0, 0.22, 0.48, 0.74, 1],
                      ease: 'easeOut',
                    }
              }
              style={{ transformOrigin: 'left' }}
              className="h-full w-full rounded-full bg-[#315EF5]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {HOW_IT_WORKS_STEPS.map((item, idx) => (
            <motion.div
              key={item.step}
              initial={prefersReduced ? false : { opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={
                prefersReduced
                  ? { duration: 0 }
                  : { duration: 0.3, delay: idx * 0.18, ease: [0.22, 1, 0.36, 1] }
              }
            >
              <Card className="relative h-full p-6 space-y-4 transition-[transform,border-color] duration-200 hover:-translate-y-1 hover:border-[#315EF5]/45 motion-reduce:transform-none">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center rounded-lg bg-[#EEF3FF] px-2.5 py-1 font-mono text-xs font-bold text-[#315EF5]">
                    STEP {item.step}
                  </span>
                </div>
                <div className="space-y-2">
                  <h3 className="text-base font-bold text-[#101B36]">{item.title}</h3>
                  <p className="text-sm leading-relaxed text-[#475569]">{item.description}</p>
                </div>
              </Card>
            </motion.div>
          ))}
        </div>
      </section>

      {/* 5. SAFETY GUIDE SECTION */}
      <section id="safety-guide" className="border-y border-[#E2E8F0] bg-white">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-5 space-y-4">
              <Badge variant="high" className="font-mono uppercase tracking-wider text-[11px]">
                <ShieldAlert className="w-3.5 h-3.5" />
                Safety Guide
              </Badge>
              <h2 className="text-3xl font-bold tracking-tight text-[#101B36] sm:text-4xl">
                Common Recruitment Scam Patterns to Watch For
              </h2>
              <p className="text-sm sm:text-base leading-relaxed text-[#475569]">
                Understanding these five warning signs protects you from losing money, personal
                identity documents, or academic time to fraudulent listings.
              </p>

              <Card className="p-5 bg-[#F6F8FC] space-y-2.5">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#101B36]">
                  Risk Tier Scale Used Across JobSentinel AI
                </p>
                <div className="flex flex-wrap gap-2">
                  <RiskBadge level="Low" />
                  <RiskBadge level="Medium" />
                  <RiskBadge level="High" />
                </div>
                <p className="text-xs text-[#64748B] leading-relaxed">
                  Risk assessments are indicative demo warning signals—always verify employers
                  through official company portals before applying.
                </p>
              </Card>
            </div>

            <div className="lg:col-span-7 space-y-3.5">
              {SAFETY_RED_FLAGS.map((flag) => (
                <Card
                  key={flag.title}
                  className="p-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between"
                >
                  <div className="flex items-start gap-3.5">
                    <div
                      className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${
                        flag.severity === 'High'
                          ? 'bg-[#FEF3F2] border-[#FECDCA] text-[#E5484D]'
                          : 'bg-[#FFFAEB] border-[#FEDF89] text-[#B45309]'
                      }`}
                    >
                      <AlertTriangle className="w-4 h-4" />
                    </div>
                    <div className="space-y-1">
                      <h3 className="text-sm font-bold text-[#101B36]">{flag.title}</h3>
                      <p className="text-sm leading-relaxed text-[#475569]">{flag.detail}</p>
                    </div>
                  </div>
                  <RiskBadge level={flag.severity} className="self-start shrink-0" />
                </Card>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 6. CTA SECTION — Watermelon ShimmerButton + clear hover/press CTA buttons */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <Card className="relative overflow-hidden border-[#1E2E54] bg-[#101B36] px-6 py-12 text-center text-white sm:px-12 sm:py-16">
          <div className="mx-auto max-w-2xl space-y-5">
            <Badge className="border-white/15 bg-white/10 text-slate-100 font-mono">
              JobSentinel AI
            </Badge>
            <h2 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              Before You Apply, Verify.
            </h2>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              Create your student workspace or run an instant public check before sharing your
              resume, contact details, or personal documents.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <ShimmerButton asChild variant="primary">
                <Link to="/register">
                  Get Started
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </ShimmerButton>
              <Button
                asChild
                variant="outline"
                size="lg"
                className="border-white/25 bg-white/5 text-white hover:bg-white/15 hover:border-white/40"
              >
                <Link to="/login">Login</Link>
              </Button>
            </div>
          </div>
        </Card>
      </section>
    </>
  );
}

export function LandingBelowFold() {
  return (
    <MotionConfig reducedMotion="user">
      <LandingBelowFoldInner />
    </MotionConfig>
  );
}
