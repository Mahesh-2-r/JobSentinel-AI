import { Suspense, lazy, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  BrainCircuit,
  Check,
  ClipboardList,
  Copy,
  CreditCard,
  Eye,
  FileSearch,
  Fingerprint,
  Flag,
  Info,
  Lock,
  Mail,
  ScanSearch,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { toast } from 'sonner';
import { RiskBadge } from '@/components/common/RiskBadge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/watermelon/accordion';
import { getLandingContent } from '@/services/landing.service';

const HowItWorksDemo = lazy(() =>
  import('@/components/landing/HowItWorksDemo').then((m) => ({
    default: m.HowItWorksDemo,
  }))
);

const {
  howItWorksSteps: HOW_IT_WORKS_STEPS,
  features: LANDING_FEATURES,
  safetyRedFlags: SAFETY_RED_FLAGS,
  verificationChecklist: VERIFICATION_CHECKLIST,
  aboutPillars: ABOUT_PILLARS,
  contact: CONTACT_CONFIG,
} = getLandingContent();

const FEATURE_ICONS = {
  'ai-analysis': BrainCircuit,
  'pattern-detection': FileSearch,
  'recruiter-signals': Fingerprint,
  'fee-warning': CreditCard,
  'privacy-protection': Lock,
  'explainable-indicators': Sparkles,
};

function DemoFallback() {
  return (
    <div
      aria-hidden="true"
      className="h-[460px] rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)]"
    />
  );
}

export function LandingBelowFold() {
  const prefersReduced = useReducedMotion();
  const [copiedEmail, setCopiedEmail] = useState(false);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(CONTACT_CONFIG.supportEmail);
      setCopiedEmail(true);
      toast.success('Support email copied to clipboard.');
      window.setTimeout(() => setCopiedEmail(false), 2400);
    } catch {
      toast.info(`Email: ${CONTACT_CONFIG.supportEmail}`);
    }
  };

  return (
    <>
      {/* 2. HOW IT WORKS SECTION */}
      <section
        id="how-it-works"
        className="landing-section border-b border-[var(--border-subtle)] bg-[var(--surface-alt)]"
      >
        <div className="mx-auto w-[92%] max-w-[1600px] py-20 sm:py-24">
          <div className="max-w-2xl space-y-3 mb-12">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2563EB] dark:text-[#60A5FA]">
              How It Works
            </p>
            <h2 className="text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl [text-wrap:balance]">
              Three Clear Steps From Posting to Clarity
            </h2>
            <p className="text-sm sm:text-base text-[var(--text-muted)] dark:text-[#94A3B8] leading-relaxed [text-wrap:pretty]">
              Submit a suspicious listing, inspect automated signals, and review transparent risk
              explanations before you apply.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3 mb-12">
            {HOW_IT_WORKS_STEPS.map((item, idx) => (
              <motion.div
                key={item.step}
                initial={prefersReduced ? false : { opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={
                  prefersReduced
                    ? { duration: 0 }
                    : { duration: 0.35, delay: idx * 0.08, ease: [0.22, 1, 0.36, 1] }
                }
              >
                <Card className="h-full p-6 sm:p-7 flex flex-col justify-between gap-5 transition-[transform,border-color] duration-200 hover:-translate-y-1 hover:border-[#2563EB]/45 motion-reduce:transform-none">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-3">
                      <span className="inline-flex items-center rounded-lg bg-[#EFF6FF] px-3 py-1 font-mono text-xs font-bold text-[#2563EB] dark:bg-[#2563EB]/18 dark:text-[#60A5FA]">
                        STEP {item.step}
                      </span>
                      <span
                        aria-hidden="true"
                        className="h-2 w-2 rounded-full bg-[#0F766E] dark:bg-[#2DD4BF]"
                      />
                    </div>
                    <h3 className="text-lg font-bold text-[var(--text-primary)] leading-snug">
                      {item.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-[var(--text-secondary)] [text-wrap:pretty]">
                      {item.description}
                    </p>
                  </div>
                </Card>
              </motion.div>
            ))}
          </div>

          <Suspense fallback={<DemoFallback />}>
            <HowItWorksDemo />
          </Suspense>
        </div>
      </section>

      {/* 3. FEATURES SECTION */}
      <section
        id="features"
        className="landing-section border-b border-[var(--border-subtle)] bg-[var(--surface-bg)]"
      >
        <div className="mx-auto w-[92%] max-w-[1600px] py-20 sm:py-24">
          <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between mb-12">
            <div className="max-w-2xl space-y-3">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2563EB] dark:text-[#60A5FA]">
                Features
              </p>
              <h2 className="text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl [text-wrap:balance]">
                Designed to Surface Recruitment Red Flags Early
              </h2>
              <p className="text-sm sm:text-base text-[var(--text-muted)] dark:text-[#94A3B8] leading-relaxed [text-wrap:pretty]">
                Focused protection tools built for students, interns, and job seekers navigating
                online postings and direct recruiter outreach.
              </p>
            </div>
            <Button asChild variant="secondary" size="md" className="self-start md:self-auto shrink-0">
              <Link to="/scan">
                Open Job Scanner
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </Button>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {LANDING_FEATURES.map((feat, idx) => {
              const Icon = FEATURE_ICONS[feat.id as keyof typeof FEATURE_ICONS] ?? ShieldCheck;
              const isTeal = idx % 2 === 1;
              return (
                <motion.div
                  key={feat.id}
                  initial={prefersReduced ? false : { opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={
                    prefersReduced
                      ? { duration: 0 }
                      : { duration: 0.35, delay: idx * 0.06, ease: [0.22, 1, 0.36, 1] }
                  }
                >
                  <Card className="group h-full p-6 sm:p-7 space-y-4 transition-[transform,border-color,box-shadow] duration-200 ease-out hover:-translate-y-1 hover:border-[#2563EB]/45 motion-reduce:transform-none">
                    <div
                      className={
                        isTeal
                          ? 'flex h-11 w-11 items-center justify-center rounded-xl bg-[#F0FDFA] text-[#0F766E] border border-[#CCFBF1] transition-transform duration-200 group-hover:scale-105 motion-reduce:transform-none dark:bg-[#14B8A6]/15 dark:text-[#2DD4BF] dark:border-[#14B8A6]/30'
                          : 'flex h-11 w-11 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#2563EB] border border-[#DBEAFE] transition-transform duration-200 group-hover:scale-105 motion-reduce:transform-none dark:bg-[#2563EB]/18 dark:text-[#60A5FA] dark:border-[#3B82F6]/30'
                      }
                    >
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <div className="space-y-2">
                      <h3 className="text-lg font-bold text-[var(--text-primary)] leading-snug">
                        {feat.title}
                      </h3>
                      <p className="text-sm leading-relaxed text-[var(--text-secondary)] [text-wrap:pretty]">
                        {feat.description}
                      </p>
                    </div>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. SAFETY GUIDE SECTION */}
      <section
        id="safety-guide"
        className="landing-section border-b border-[var(--border-subtle)] bg-[var(--surface-alt)]"
      >
        <div className="mx-auto w-[92%] max-w-[1600px] py-20 sm:py-24">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between mb-12">
            <div className="max-w-2xl space-y-3">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#0F766E] dark:text-[#2DD4BF]">
                Safety Guide
              </p>
              <h2 className="text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl [text-wrap:balance]">
                Common Recruitment Scams to Recognize Early
              </h2>
              <p className="text-sm sm:text-base leading-relaxed text-[var(--text-muted)] dark:text-[#94A3B8] [text-wrap:pretty]">
                Learn the warning patterns behind common job and internship scams so you can protect
                your finances, identity documents, and time.
              </p>
            </div>

            <Dialog>
              <DialogTrigger asChild>
                <Button variant="secondary" size="md" className="self-start lg:self-auto shrink-0">
                  <ClipboardList className="w-4 h-4 text-[#2563EB] dark:text-[#60A5FA]" aria-hidden="true" />
                  Pre-Apply Safety Checklist
                </Button>
              </DialogTrigger>
              <DialogContent className="border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--text-primary)] max-w-xl max-h-[85dvh] overflow-y-auto overscroll-contain">
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2 text-xl font-bold">
                    <ShieldCheck className="w-5 h-5 text-[#0F766E] dark:text-[#2DD4BF]" aria-hidden="true" />
                    Quick Safety Checklist Before Applying
                  </DialogTitle>
                  <DialogDescription className="text-[var(--text-secondary)]">
                    Review these four checks whenever an offer arrives through email, messaging apps,
                    or job portals.
                  </DialogDescription>
                </DialogHeader>
                <ul className="space-y-3 pt-2">
                  {VERIFICATION_CHECKLIST.map((item) => (
                    <li
                      key={item.id}
                      className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-alt)] p-3.5 space-y-1"
                    >
                      <p className="text-sm font-semibold text-[var(--text-primary)]">
                        {item.question}
                      </p>
                      <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                        {item.guidance}
                      </p>
                    </li>
                  ))}
                </ul>
              </DialogContent>
            </Dialog>
          </div>

          {/* Five Common Scam Cards */}
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3 mb-12">
            {SAFETY_RED_FLAGS.map((flag) => (
              <Card
                key={flag.id}
                className="h-full p-6 flex flex-col justify-between gap-4 transition-[transform,border-color] duration-150 hover:-translate-y-0.5 hover:border-[var(--border-strong)] motion-reduce:transform-none"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${
                        flag.severity === 'High'
                          ? 'bg-[#FEF3F2] border-[#FECDCA] text-[#E5484D] dark:bg-[#E5484D]/15 dark:border-[#F87171]/35 dark:text-[#FCA5A5]'
                          : 'bg-[#FFFAEB] border-[#FEDF89] text-[#B45309] dark:bg-[#F2A93B]/15 dark:border-[#FBBF24]/35 dark:text-[#FCD34D]'
                      }`}
                    >
                      <AlertTriangle className="w-4 h-4" aria-hidden="true" />
                    </div>
                    <RiskBadge level={flag.severity} />
                  </div>
                  <h3 className="text-base font-bold text-[var(--text-primary)]">{flag.title}</h3>
                  <p className="text-sm leading-relaxed text-[var(--text-secondary)] [text-wrap:pretty]">
                    {flag.description}
                  </p>
                </div>

                <div className="rounded-lg border border-[#CCFBF1] bg-[#F0FDFA] px-3.5 py-2.5 text-xs font-medium text-[#0F766E] dark:border-[#14B8A6]/30 dark:bg-[#14B8A6]/12 dark:text-[#2DD4BF]">
                  <span className="font-semibold">Actionable tip: </span>
                  {flag.actionTip}
                </div>
              </Card>
            ))}

            {/* 6th Grid Card: Risk Tier Reference */}
            <Card className="h-full p-6 flex flex-col justify-between gap-4 bg-[var(--surface-card)]">
              <div className="space-y-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#EFF6FF] border border-[#BFDBFE] text-[#2563EB] dark:bg-[#2563EB]/18 dark:border-[#3B82F6]/35 dark:text-[#60A5FA]">
                  <ShieldAlert className="w-4 h-4" aria-hidden="true" />
                </div>
                <h3 className="text-base font-bold text-[var(--text-primary)]">
                  How Risk Tiers Help
                </h3>
                <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                  JobSentinel AI groups warning signals into three tiers so you know when to pause
                  and double-check an employer before applying.
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  <RiskBadge level="Low" />
                  <RiskBadge level="Medium" />
                  <RiskBadge level="High" />
                </div>
              </div>
              <p className="text-xs leading-relaxed text-[var(--text-muted)]">
                Automated assessments highlight risk cues—always confirm job openings on the
                company’s official portal.
              </p>
            </Card>
          </div>

          {/* Actionable Accordion */}
          <div className="max-w-4xl space-y-4">
            <p className="text-sm font-semibold text-[var(--text-primary)]">
              Step-by-step questions to ask before sharing personal details
            </p>
            <Accordion type="multiple" defaultValue={['check-domain']}>
              {VERIFICATION_CHECKLIST.map((item) => (
                <AccordionItem key={item.id} value={item.id}>
                  <AccordionTrigger>{item.question}</AccordionTrigger>
                  <AccordionContent>{item.guidance}</AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        </div>
      </section>

      {/* 5. ABOUT SECTION */}
      <section
        id="about"
        className="landing-section border-b border-[var(--border-subtle)] bg-[var(--surface-bg)]"
      >
        <div className="mx-auto w-[92%] max-w-[1600px] py-20 sm:py-24">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-5 space-y-4">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2563EB] dark:text-[#60A5FA]">
                About JobSentinel AI
              </p>
              <h2 className="text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl [text-wrap:balance]">
                An AI-Assisted Safety Layer for Modern Job Seekers
              </h2>
              <p className="text-sm sm:text-base leading-relaxed text-[var(--text-secondary)] [text-wrap:pretty]">
                JobSentinel AI is built as an approachable recruitment safety tool that helps
                students and job seekers evaluate questionable job and internship postings before
                they apply or share personal documents.
              </p>
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-alt)] p-4 flex items-start gap-3">
                <Eye className="w-5 h-5 text-[#0F766E] dark:text-[#2DD4BF] shrink-0 mt-0.5" aria-hidden="true" />
                <p className="text-xs sm:text-sm leading-relaxed text-[var(--text-secondary)]">
                  Risk outputs are automated advisory signals, not independently verified claims
                  about an employer. Transparent explanations let you inspect every cue yourself.
                </p>
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 gap-5 sm:grid-cols-2">
              {ABOUT_PILLARS.map((pillar) => (
                <Card key={pillar.id} className="h-full p-6 space-y-3">
                  <span className="inline-flex items-center rounded-md bg-[#EFF6FF] px-2.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#2563EB] dark:bg-[#2563EB]/18 dark:text-[#60A5FA]">
                    {pillar.label}
                  </span>
                  <h3 className="text-base font-bold text-[var(--text-primary)] leading-snug">
                    {pillar.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-[var(--text-secondary)] [text-wrap:pretty]">
                    {pillar.description}
                  </p>
                </Card>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 6. CONTACT SECTION */}
      <section
        id="contact"
        className="landing-section bg-[var(--surface-alt)]"
      >
        <div className="mx-auto w-[92%] max-w-[1600px] py-20 sm:py-24">
          <div className="max-w-2xl space-y-3 mb-10">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2563EB] dark:text-[#60A5FA]">
              Contact
            </p>
            <h2 className="text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl [text-wrap:balance]">
              Questions, Feedback, or Suspicious Listings
            </h2>
            <p className="text-sm sm:text-base leading-relaxed text-[var(--text-muted)] dark:text-[#94A3B8] [text-wrap:pretty]">
              Reach out using the configured support address below or jump straight into the
              available scanning and reporting tools.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <Card className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6">
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#2563EB] border border-[#DBEAFE] dark:bg-[#2563EB]/18 dark:text-[#60A5FA] dark:border-[#3B82F6]/30">
                    <Mail className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-[var(--text-primary)]">
                      Direct Contact Details
                    </h3>
                    <p className="text-xs text-[var(--text-muted)]">
                      Configured support address for JobSentinel AI
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-alt)] px-4 py-3.5">
                  <a
                    href={`mailto:${CONTACT_CONFIG.supportEmail}`}
                    className="font-mono text-sm font-semibold text-[#2563EB] dark:text-[#60A5FA] hover:underline break-all"
                  >
                    {CONTACT_CONFIG.supportEmail}
                  </a>
                  <div className="flex items-center gap-2 shrink-0">
                    <Button type="button" variant="secondary" size="sm" onClick={handleCopyEmail}>
                      {copiedEmail ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[#0F766E] dark:text-[#2DD4BF]" aria-hidden="true" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Copy Email</span>
                        </>
                      )}
                    </Button>
                    <Button asChild variant="primary" size="sm">
                      <a href={`mailto:${CONTACT_CONFIG.supportEmail}`}>Open Email App</a>
                    </Button>
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-alt)] p-4 text-xs leading-relaxed text-[var(--text-secondary)]">
                <Info className="w-4 h-4 text-[#2563EB] dark:text-[#60A5FA] shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  Direct web contact form submission is not displayed here because no contact
                  messaging endpoint is configured on the backend API. Use your email client above
                  or submit suspicious job reports through the connected reporting tools.
                </span>
              </div>
            </Card>

            <div className="lg:col-span-5 grid grid-cols-1 gap-5">
              <Card className="p-6 flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
                    <ScanSearch className="w-4 h-4 text-[#2563EB] dark:text-[#60A5FA]" aria-hidden="true" />
                    <span>Evaluate a Job Posting</span>
                  </div>
                  <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                    Check a job description, recruiter email, or compensation offer immediately
                    without signing in.
                  </p>
                </div>
                <Button asChild variant="primary" size="md" className="self-start">
                  <Link to="/scan">
                    Open Public Scanner
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                </Button>
              </Card>

              <Card className="p-6 flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
                    <Flag className="w-4 h-4 text-[#0F766E] dark:text-[#2DD4BF]" aria-hidden="true" />
                    <span>Report a Suspicious Job</span>
                  </div>
                  <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                    Signed-in job seekers can log suspicious postings directly to the backend
                    reports API for administrative review.
                  </p>
                </div>
                <Button asChild variant="secondary" size="md" className="self-start">
                  <Link to="/job-seeker/report-scam">
                    Go to Scam Reporting
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                </Button>
              </Card>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
