import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion, useScroll, useSpring } from 'motion/react';
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  BadgeDollarSign,
  BrainCircuit,
  CheckCircle2,
  FileSearch,
  Gauge as GaugeIcon,
  Lock,
  MailWarning,
  ScanSearch,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { CursorSpotlightBackground } from '@/components/motion/CursorSpotlightBackground';
import { MagneticButton } from '@/components/motion/MagneticButton';
import { SignalDissectionVisual } from '@/components/motion/SignalDissectionVisual';
import { SculpturalVisual } from '@/components/motion/SculpturalVisual';
import {
  AnimatedCounter,
  AnimatedSectionRule,
  ClipReveal,
  Reveal,
  ScrollParallax,
  StaggerGroup,
  StaggerItem,
} from '@/components/motion/MotionPrimitives';
import { SUPPORT_FAQS } from '@/domain/mockData';

const CAPABILITIES = [
  {
    id: 'job-analysis',
    num: '01',
    icon: FileSearch,
    title: 'Intelligent Job Analysis',
    summary:
      'Parses job titles, descriptions, shortened links, and formatting anomalies to isolate urgent bait phrasing before you click.',
    sampleFlagged: 'Urgent hiring! Click bit.ly/job-slot to reserve position in 2 hours.',
    sampleNormal: 'Frontend Intern — Apply directly via northstarfintech.com/careers.',
    weightBadge: 'Up to +20 pts',
    accentColor: 'var(--brand-primary)',
  },
  {
    id: 'recruiter-check',
    num: '02',
    icon: UserCheck,
    title: 'Recruiter Verification Indicators',
    summary:
      'Cross-checks recruiter email domains against the company website and flags free webmail or Telegram/WhatsApp-only contact.',
    sampleFlagged: 'hr.novatech.careers@gmail.com (Domain mismatch with website)',
    sampleNormal: 'talent@northstarfintech.com (Matches company domain)',
    weightBadge: 'Up to +22 pts',
    accentColor: 'var(--brand-secondary)',
  },
  {
    id: 'salary-anomaly',
    num: '03',
    icon: BadgeDollarSign,
    title: 'Salary & Stipend Anomaly Detection',
    summary:
      'Evaluates compensation promises relative to role seniority, experience required, and stated daily hours.',
    sampleFlagged: 'Rs. 90,000/month promised for 2 hrs/day entry-level remote tasks.',
    sampleNormal: 'Rs. 30,000/month stipend for full-time 40 hrs/week engineering intern.',
    weightBadge: 'Up to +18 pts',
    accentColor: 'var(--risk-medium)',
  },
  {
    id: 'suspicious-reqs',
    num: '04',
    icon: AlertTriangle,
    title: 'Suspicious Requirement Detection',
    summary:
      'Flags upfront registration fees, laptop deposits, paid certificates, and premature KYC/bank credential demands.',
    sampleFlagged: 'Pay Rs. 1,499 refundable onboarding kit fee & upload Aadhaar + PAN.',
    sampleNormal: 'Submit GitHub profile, portfolio link, and technical assessment.',
    weightBadge: 'Up to +28 pts',
    accentColor: 'var(--risk-high)',
  },
  {
    id: 'risk-scoring',
    num: '05',
    icon: GaugeIcon,
    title: 'Transparent 0–100 Risk Scoring',
    summary:
      'Synthesizes all weighted detection pillars into Low (0–30), Medium (31–60), and High (61–100) risk bands.',
    sampleFlagged: 'Score 84/100 → HIGH RISK (4 critical red-flag triggers fired)',
    sampleNormal: 'Score 14/100 → LOW RISK (Minor unverified details noted)',
    weightBadge: '0–100 Scale',
    accentColor: 'var(--risk-low)',
  },
  {
    id: 'explainable-ai',
    num: '06',
    icon: BrainCircuit,
    title: 'Explainable AI Results',
    summary:
      'Every point added to the risk score quotes exact evidence from your submission in plain English.',
    sampleFlagged: '"An upfront registration fee was mentioned in application requirements."',
    sampleNormal: '"Recruiter email shares the company domain; no fee demands detected."',
    weightBadge: 'Direct Quotes',
    accentColor: 'var(--brand-secondary)',
  },
];

const TIMELINE_STEPS = [
  {
    step: '01',
    title: 'Submit Opportunity',
    description:
      'Paste the job advertisement, recruiter email, compensation claim, and application link into the structured workspace.',
  },
  {
    step: '02',
    title: 'Dissect Risk Signals',
    description:
      'ScamShield isolates upfront payment phrases, domain mismatches, unrealistic hourly pay, and premature PII requests.',
  },
  {
    step: '03',
    title: 'Verify With Confidence',
    description:
      'Inspect an explainable 0–100 gauge, category contribution chart, quoted evidence, and defensive checklists.',
  },
];

const SCAM_RED_FLAGS = [
  {
    title: 'Pay-to-Apply & Security Deposits',
    severity: 'HIGH RISK',
    tone: 'text-[var(--risk-high)] border-[var(--risk-high-border)] bg-[var(--risk-high-bg)]',
    description: 'Registration fees, kit charges, or "refundable" UPI deposits before onboarding.',
  },
  {
    title: 'Fake Recruiter Impersonation',
    severity: 'HIGH RISK',
    tone: 'text-[var(--risk-high)] border-[var(--risk-high-border)] bg-[var(--risk-high-bg)]',
    description: 'Outreach via free Gmail/Yahoo inboxes or unverified WhatsApp & Telegram handles.',
  },
  {
    title: 'Unrealistic Salary Promises',
    severity: 'MEDIUM RISK',
    tone: 'text-[var(--risk-medium)] border-[var(--risk-medium-border)] bg-[var(--risk-medium-bg)]',
    description: 'Inflated monthly stipends or daily payouts promised for 1–2 hours of simple tasks.',
  },
  {
    title: 'Sensitive Identity Theft',
    severity: 'HIGH RISK',
    tone: 'text-[var(--risk-high)] border-[var(--risk-high-border)] bg-[var(--risk-high-bg)]',
    description: 'Premature demands for Aadhaar, PAN, SSN, passport scans, or banking OTP codes.',
  },
  {
    title: 'Guaranteed Offer Traps',
    severity: 'MEDIUM RISK',
    tone: 'text-[var(--risk-medium)] border-[var(--risk-medium-border)] bg-[var(--risk-medium-bg)]',
    description: 'Instant offer letters guaranteeing 100% placement without any technical screening.',
  },
];

export function LandingPage() {
  const [activeCapIndex, setActiveCapIndex] = useState(0);
  const activeCap = CAPABILITIES[activeCapIndex];
  const prefersReduced = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 260, damping: 32, restDelta: 0.001 });

  return (
    <div
      id="top"
      style={{ backgroundColor: '#EAE0F0' }}
      className="min-h-screen flex flex-col text-foreground relative theme-transition"
    >
      <CursorSpotlightBackground className="!bg-transparent" />
      {!prefersReduced && (
        <motion.div
          aria-hidden="true"
          style={{ scaleX, transformOrigin: '0% 50%' }}
          className="fixed top-0 inset-x-0 h-[2px] z-50 bg-gradient-to-r from-[var(--brand-primary)] via-[var(--brand-secondary)] to-[var(--brand-champagne)] pointer-events-none"
        />
      )}
      <Navbar />

      <main className="flex-1 relative z-10">
        {/* 1. HERO SECTION — EXPRESSIVE TYPOGRAPHY + INTERACTIVE DISSECTION LENS */}
        <section className="relative overflow-hidden border-b border-border">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 pt-16 pb-20 lg:pt-24 lg:pb-28">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
              {/* Left Editorial Copy — Choreographed Entrance */}
              <div className="lg:col-span-6 space-y-7">
                <motion.div
                  initial={prefersReduced ? false : { opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
                  className="inline-flex items-center gap-2.5 px-3 py-1 rounded-md bg-card border border-[var(--brand-primary-border)] text-[11px] font-mono uppercase tracking-[0.14em] text-[var(--brand-primary)] shadow-xs"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-[var(--brand-secondary)]" />
                  <span>Recruitment Fraud Intelligence</span>
                </motion.div>

                <ClipReveal delay={0.06}>
                  <h1
                    style={{ color: '#4E1535' }}
                    className="text-4xl sm:text-5xl lg:text-[60px] font-display font-bold tracking-[-0.03em] leading-[1.03]"
                  >
                    Your First Line of Defense Against{' '}
                    <span style={{ color: '#5E1D3F' }}>Recruitment Fraud.</span>
                  </h1>
                </ClipReveal>

                <motion.p
                  initial={prefersReduced ? false : { opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.14, duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
                  className="text-base sm:text-lg text-muted-foreground max-w-xl leading-relaxed"
                >
                  Dissect job postings and internships with explainable heuristic signals before
                  sharing personal documents, resumes, or deposits.
                </motion.p>

                <motion.div
                  initial={prefersReduced ? false : { opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.22, duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
                  className="flex flex-wrap items-center gap-3.5 pt-1"
                >
                  <MagneticButton>
                    <Button
                      asChild
                      size="lg"
                      className="h-12 px-7 rounded-md bg-[var(--cta-bg)] hover:bg-[var(--cta-hover)] text-[var(--cta-text)] font-semibold"
                    >
                      <Link to="/analyze">
                        <ScanSearch className="w-4 h-4" />
                        Analyze a Job
                      </Link>
                    </Button>
                  </MagneticButton>

                  <Button
                    asChild
                    variant="outline"
                    size="lg"
                    className="h-12 px-6 rounded-md border-[var(--border-strong)] bg-card hover:bg-secondary hover:border-[var(--brand-primary)]/50 text-foreground"
                  >
                    <a href="#features">
                      Explore Protection
                      <ArrowRight className="w-4 h-4 text-[var(--brand-primary)]" />
                    </a>
                  </Button>
                </motion.div>

                <motion.div
                  initial={prefersReduced ? false : { opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.28, duration: 0.38 }}
                  className="pt-2 flex flex-wrap items-center gap-2 text-xs"
                >
                  <span className="text-muted-foreground font-mono text-[11px] uppercase tracking-wider mr-1">
                    Choose Portal:
                  </span>
                  <Link
                    to="/login?role=student"
                    className="px-2.5 py-1 rounded border border-[var(--border-strong)] bg-card hover:bg-secondary hover:border-[var(--brand-primary)]/60 text-foreground transition-all duration-150"
                  >
                    Student / User Login
                  </Link>
                  <Link
                    to="/login?role=recruiter"
                    className="px-2.5 py-1 rounded border border-[var(--border-strong)] bg-card hover:bg-secondary hover:border-[var(--brand-primary)]/60 text-foreground transition-all duration-150"
                  >
                    Recruiter Login
                  </Link>
                  <Link
                    to="/login?role=admin"
                    className="px-2.5 py-1 rounded border border-[var(--border-strong)] bg-card hover:bg-secondary hover:border-[var(--brand-secondary)]/60 text-[var(--brand-secondary)] transition-all duration-150"
                  >
                    Admin Login
                  </Link>
                </motion.div>

                <motion.div
                  initial={prefersReduced ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.34, duration: 0.4 }}
                  className="pt-4 border-t border-border flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-muted-foreground"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[var(--brand-primary)]" />
                    Direct Evidence Quotes
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[var(--brand-primary)]" />
                    Student &amp; Job-Seeker Built
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-[var(--brand-secondary)]" />
                    FastAPI + Heuristic Engine
                  </span>
                </motion.div>
              </div>

              {/* Right Custom Interactive Visual: Signal Dissection Lens */}
              <motion.div
                initial={prefersReduced ? false : { opacity: 0, x: 24, scale: 0.97 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                transition={{ duration: 0.56, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
                className="lg:col-span-6"
              >
                <ScrollParallax range={16}>
                  <SignalDissectionVisual />
                </ScrollParallax>
              </motion.div>
            </div>
          </div>
        </section>

        {/* 2. HAIRLINE DEMO TELEMETRY BAR */}
        <section className="border-b border-border bg-[var(--bg-sidebar)]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
            <div className="grid grid-cols-1 md:grid-cols-12 divide-y md:divide-y-0 md:divide-x divide-border">
              <div className="md:col-span-3 py-7 md:pr-8 flex flex-col justify-center">
                <span className="text-[11px] font-mono uppercase tracking-[0.16em] text-[var(--brand-secondary)]">
                  Illustrative Metrics
                </span>
                <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                  Demo coverage benchmarks for this heuristic frontend prototype.
                </p>
              </div>
              <div className="md:col-span-3 py-7 md:px-8">
                <span className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
                  Opportunities Analysed
                </span>
                <p className="text-3xl font-display font-bold text-foreground mt-1.5 font-mono tabular-nums">
                  <AnimatedCounter value={1250} suffix="+" />
                </p>
              </div>
              <div className="md:col-span-3 py-7 md:px-8">
                <span className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
                  Fraud Signals Tracked
                </span>
                <p className="text-3xl font-display font-bold text-[var(--brand-primary)] mt-1.5 font-mono tabular-nums">
                  <AnimatedCounter value={45} suffix="+ Rules" />
                </p>
              </div>
              <div className="md:col-span-3 py-7 md:pl-8">
                <span className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
                  Detection Pillars
                </span>
                <p className="text-3xl font-display font-bold text-foreground mt-1.5 font-mono tabular-nums">
                  0<AnimatedCounter value={6} format={false} suffix=" Core" />
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 3. INTERACTIVE DETECTION CAPABILITIES EXPLORER (#features) */}
        <section id="features" className="py-24 border-b border-border bg-background">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.4 }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end mb-14"
            >
              <div className="lg:col-span-7">
                <span className="text-[11px] font-mono uppercase tracking-[0.18em] text-[var(--brand-primary)]">
                  01 / Security Architecture
                </span>
                <h2 className="text-3xl sm:text-4xl font-display font-bold tracking-tight text-foreground mt-2">
                  Six interactive inspection engines built for clarity
                </h2>
              </div>
              <p className="lg:col-span-5 text-sm sm:text-base text-muted-foreground leading-relaxed">
                Select any capability below to inspect how ScamShield differentiates deceptive
                signals from standard hiring practices.
              </p>
            </motion.div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Left Interactive Capability Index */}
              <div className="lg:col-span-5 divide-y divide-border border-t border-b border-border">
                {CAPABILITIES.map((cap, idx) => {
                  const Icon = cap.icon;
                  const isActive = idx === activeCapIndex;
                  return (
                    <button
                      key={cap.id}
                      type="button"
                      onClick={() => setActiveCapIndex(idx)}
                      className={`group relative w-full py-4 px-3 text-left flex items-center justify-between gap-4 transition-colors ${
                        isActive ? 'text-foreground' : 'hover:bg-card/60'
                      }`}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="landing-cap-active"
                          transition={{ type: 'spring', stiffness: 360, damping: 32 }}
                          className="absolute inset-0 bg-card border-l-2 border-l-[var(--brand-primary)] z-0"
                        />
                      )}
                      <div className="relative z-10 flex items-center gap-3.5 min-w-0">
                        <span className="font-mono text-xs text-[var(--brand-primary)]">{cap.num}</span>
                        <Icon
                          className={`w-4 h-4 shrink-0 transition-colors ${
                            isActive ? 'text-[var(--brand-secondary)]' : 'text-muted-foreground group-hover:text-foreground'
                          }`}
                        />
                        <span
                          className={`text-sm font-medium truncate ${
                            isActive ? 'text-foreground' : 'text-muted-foreground group-hover:text-foreground'
                          }`}
                        >
                          {cap.title}
                        </span>
                      </div>
                      <ArrowRight
                        className={`relative z-10 w-3.5 h-3.5 shrink-0 transition-transform duration-200 ${
                          isActive
                            ? 'text-[var(--brand-primary)] translate-x-0.5'
                            : 'text-[var(--text-subtle)] group-hover:translate-x-0.5'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>

              {/* Right Live Animated Specimen Panel */}
              <div className="lg:col-span-7">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeCap.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                    className="rounded-xl border border-border bg-card interactive-card p-6 sm:p-8 space-y-6"
                  >
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-border">
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono text-xs px-2 py-0.5 rounded bg-secondary border border-[var(--brand-primary)]/35 text-[var(--brand-primary)]">
                        LAYER {activeCap.num}
                      </span>
                      <h3 className="text-lg sm:text-xl font-display font-bold text-foreground">
                        {activeCap.title}
                      </h3>
                    </div>
                    <span className="font-mono text-xs text-[var(--brand-secondary)]">
                      {activeCap.weightBadge}
                    </span>
                  </div>

                  <p className="text-sm text-muted-foreground leading-relaxed">{activeCap.summary}</p>

                  <div className="space-y-3">
                    <div className="p-4 rounded-lg bg-background border border-[var(--risk-high-border)] space-y-1">
                      <span className="block text-[10px] font-mono uppercase tracking-wider text-[var(--risk-high)]">
                        Flagged Anomaly Sample
                      </span>
                      <p className="text-xs font-mono text-foreground leading-relaxed">
                        {activeCap.sampleFlagged}
                      </p>
                    </div>

                    <div className="p-4 rounded-lg bg-background border border-[var(--brand-primary)]/30 space-y-1">
                      <span className="block text-[10px] font-mono uppercase tracking-wider text-[var(--brand-primary)]">
                        Standard Pattern Baseline
                      </span>
                      <p className="text-xs font-mono text-muted-foreground leading-relaxed">
                        {activeCap.sampleNormal}
                      </p>
                    </div>
                  </div>

                  <div className="pt-2 flex items-center justify-between text-xs">
                    <span className="text-[var(--text-subtle)] font-mono">
                      PIPELINE STATUS: READY
                    </span>
                    <Progress
                      value={Math.round(((activeCapIndex + 1) / CAPABILITIES.length) * 100)}
                      className="w-32 h-1 bg-secondary [&>[data-slot=progress-indicator]]:bg-[var(--brand-primary)]"
                    />
                  </div>
                </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </div>
        </section>

        {/* 4. METHODOLOGY — CONTRASTING EDITORIAL AUBERGINE / PORCELAIN BAND */}
        <section
          id="how-it-works"
          className="py-24 bg-[#4C1D33] text-[#FAF6F0] dark:bg-[#EFE9DF] dark:text-[#1E1A1D] border-b border-border transition-colors duration-300"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
            <Reveal className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-10">
              <div className="max-w-2xl">
                <span className="text-[11px] font-mono font-semibold uppercase tracking-[0.18em] text-[#DFC086] dark:text-[#4C1D33]">
                  02 / Methodology
                </span>
                <h2 className="text-3xl sm:text-4xl font-display font-bold tracking-tight text-[#FAF6F0] dark:text-[#1E1A1D] mt-2">
                  How ScamShield AI Works
                </h2>
              </div>
              <p className="text-sm text-[#E8DCE1] dark:text-[#4F464B] max-w-sm">
                Three structured stages from opportunity intake to explainable threat verification.
              </p>
            </Reveal>

            <AnimatedSectionRule className="bg-[#FAF6F0]/22 dark:bg-[#1E1A1D]/18" />

            <StaggerGroup className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#FAF6F0]/18 dark:divide-[#1E1A1D]/15 pt-2">
              {TIMELINE_STEPS.map((item, idx) => (
                <StaggerItem
                  key={item.step}
                  className={`py-10 ${
                    idx === 0 ? 'md:pr-10' : idx === 1 ? 'md:px-10' : 'md:pl-10'
                  } space-y-4`}
                >
                  <span className="inline-block font-mono text-4xl font-bold text-[#DFC086] dark:text-[#4C1D33]">
                    {item.step}
                  </span>
                  <h3 className="text-xl font-display font-bold text-[#FAF6F0] dark:text-[#1E1A1D]">{item.title}</h3>
                  <p className="text-sm text-[#E8DCE1] dark:text-[#4F464B] leading-relaxed">{item.description}</p>
                </StaggerItem>
              ))}
            </StaggerGroup>
          </div>
        </section>

        {/* 5. COMMON FRAUD PATTERNS — STRUCTURED THREAT LEDGER */}
        <section className="py-24 bg-[var(--bg-sidebar)] border-b border-border">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
              <Reveal className="lg:col-span-5 space-y-5">
                <span className="text-[11px] font-mono uppercase tracking-[0.18em] text-[var(--risk-high)]">
                  03 / Threat Taxonomy
                </span>
                <h2 className="text-3xl sm:text-4xl font-display font-bold tracking-tight text-foreground">
                  Common Recruitment Fraud Indicators
                </h2>
                <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                  High-frequency deception tactics targeting students, recent graduates, and remote
                  applicants.
                </p>
                <div className="pt-2">
                  <Button
                    asChild
                    variant="outline"
                    size="sm"
                    className="rounded-md border-[var(--border-strong)] bg-card text-foreground hover:border-[var(--brand-primary)]/50 hover:bg-secondary"
                  >
                    <Link to="/awareness">
                      Open Awareness Hub
                      <ArrowRight className="w-3.5 h-3.5 text-[var(--brand-primary)]" />
                    </Link>
                  </Button>
                </div>
              </Reveal>

              <StaggerGroup className="lg:col-span-7 divide-y divide-border border-t border-b border-border">
                {SCAM_RED_FLAGS.map((scam) => (
                  <StaggerItem
                    key={scam.title}
                    className="py-5 px-2 -mx-2 rounded-md flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-card/70 transition-colors"
                  >
                    <div className="space-y-1 max-w-lg">
                      <h3 className="text-base font-display font-semibold text-foreground">
                        {scam.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                        {scam.description}
                      </p>
                    </div>
                    <span
                      className={`self-start sm:self-center shrink-0 text-[10px] font-mono font-semibold px-2.5 py-1 rounded border ${scam.tone}`}
                    >
                      {scam.severity}
                    </span>
                  </StaggerItem>
                ))}
              </StaggerGroup>
            </div>
          </div>
        </section>

        {/* 6. SAFETY PRINCIPLES & FAQ */}
        <section id="about" className="py-24 border-b border-border bg-background">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 space-y-20">
            <Reveal className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
              <div className="lg:col-span-6 space-y-4">
                <span className="text-[11px] font-mono uppercase tracking-[0.18em] text-[var(--brand-primary)]">
                  04 / Responsible AI
                </span>
                <h2 className="text-3xl font-display font-bold tracking-tight text-foreground">
                  Built for transparency, ready for ML scale
                </h2>
                <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                  Students and early-career applicants face rising waves of fake remote
                  internships, fee scams, and credential phishing. ScamShield AI uses an isolated
                  risk analysis pipeline connected with Python FastAPI NLP/ML and transparent evidence scoring.
                </p>
              </div>

              <div className="lg:col-span-6 divide-y divide-border border-t border-b border-border">
                <div className="py-4 flex items-start gap-3 text-sm text-muted-foreground">
                  <ShieldAlert className="w-4 h-4 text-[var(--risk-medium)] shrink-0 mt-1" />
                  <span>Never claims live external company verification where none ran.</span>
                </div>
                <div className="py-4 flex items-start gap-3 text-sm text-muted-foreground">
                  <MailWarning className="w-4 h-4 text-[var(--brand-secondary)] shrink-0 mt-1" />
                  <span>Quotes exact evidence directly from submitted job text and domains.</span>
                </div>
                <div className="py-4 flex items-start gap-3 text-sm text-muted-foreground">
                  <ShieldCheck className="w-4 h-4 text-[var(--brand-primary)] shrink-0 mt-1" />
                  <span>Provides actionable defensive steps alongside every risk score.</span>
                </div>
              </div>
            </Reveal>

            <Reveal id="faq" className="pt-8 border-t border-border grid grid-cols-1 lg:grid-cols-12 gap-12">
              <div className="lg:col-span-4">
                <span className="text-[11px] font-mono uppercase tracking-[0.18em] text-[var(--brand-secondary)]">
                  FAQ
                </span>
                <h2 className="text-2xl sm:text-3xl font-display font-bold tracking-tight text-foreground mt-2">
                  Frequently Asked Questions
                </h2>
              </div>

              <div className="lg:col-span-8">
                <Accordion
                  type="single"
                  collapsible
                  defaultValue="faq-0"
                  className="divide-y divide-border border-t border-b border-border"
                >
                  {SUPPORT_FAQS.map((item, idx) => (
                    <AccordionItem key={item.q} value={`faq-${idx}`} className="border-none px-1">
                      <AccordionTrigger className="hover:no-underline py-5 text-left text-sm sm:text-base font-medium text-foreground">
                        {item.q}
                      </AccordionTrigger>
                      <AccordionContent className="text-xs sm:text-sm text-muted-foreground leading-relaxed pb-5">
                        {item.a}
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              </div>
            </Reveal>
          </div>
        </section>

        {/* 7. FINAL EDITORIAL CTA BAND */}
        <section className="py-24 bg-[var(--bg-sidebar)]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
            <Reveal className="rounded-xl border border-[var(--brand-primary-border)] bg-card shadow-[var(--shadow-card)] p-8 sm:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-8 space-y-5">
                <span className="inline-block px-2.5 py-1 rounded bg-[var(--brand-secondary)]/12 border border-[var(--brand-secondary)]/35 text-[var(--brand-secondary)] text-[11px] font-mono uppercase tracking-wider">
                  Verify Before Applying
                </span>
                <h2 className="text-3xl sm:text-5xl font-display font-bold tracking-tight text-foreground">
                  Don&apos;t Apply Blindly. Verify First.
                </h2>
                <p className="text-sm sm:text-base text-muted-foreground max-w-xl leading-relaxed">
                  Run a structured risk simulation on any job or internship posting before sharing
                  personal documents or paying any fee.
                </p>
                <div className="flex flex-wrap items-center gap-3.5 pt-2">
                  <MagneticButton>
                    <Button
                      asChild
                      size="lg"
                      className="h-11 px-6 rounded-md bg-[var(--cta-bg)] hover:bg-[var(--cta-hover)] text-[var(--cta-text)] font-semibold"
                    >
                      <Link to="/analyze">
                        <ScanSearch className="w-4 h-4" />
                        Analyze a Job
                      </Link>
                    </Button>
                  </MagneticButton>
                  <Button
                    asChild
                    variant="outline"
                    size="lg"
                    className="h-11 px-6 rounded-md border-[var(--border-strong)] bg-background hover:bg-secondary text-foreground"
                  >
                    <Link to="/dashboard">
                      Open Dashboard
                      <ArrowUpRight className="w-4 h-4 text-[var(--brand-primary)]" />
                    </Link>
                  </Button>
                </div>
              </div>

              <div className="hidden lg:block lg:col-span-4">
                <ScrollParallax range={12}>
                  <SculpturalVisual className="w-56 h-56 mx-auto" />
                </ScrollParallax>
              </div>
            </Reveal>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
