import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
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
import { Navbar } from '../../components/layout/Navbar';
import { Footer } from '../../components/layout/Footer';
import { CursorSpotlightBackground } from '../../components/motion/CursorSpotlightBackground';
import { MagneticButton } from '../../components/motion/MagneticButton';
import { SignalDissectionVisual } from '../../components/motion/SignalDissectionVisual';
import { SculpturalVisual } from '../../components/motion/SculpturalVisual';
import { SUPPORT_FAQS } from '../../data/mockData';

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
    accentColor: '#2EF2B8',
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
    accentColor: '#C8FF3D',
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
    accentColor: '#F5A623',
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
    accentColor: '#FF4D6A',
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
    accentColor: '#2EF2B8',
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
    accentColor: '#C8FF3D',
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
    tone: 'text-[#FF4D6A] border-[#FF4D6A]/35 bg-[#FF4D6A]/10',
    description: 'Registration fees, kit charges, or "refundable" UPI deposits before onboarding.',
  },
  {
    title: 'Fake Recruiter Impersonation',
    severity: 'HIGH RISK',
    tone: 'text-[#FF4D6A] border-[#FF4D6A]/35 bg-[#FF4D6A]/10',
    description: 'Outreach via free Gmail/Yahoo inboxes or unverified WhatsApp & Telegram handles.',
  },
  {
    title: 'Unrealistic Salary Promises',
    severity: 'MEDIUM RISK',
    tone: 'text-[#F5A623] border-[#F5A623]/35 bg-[#F5A623]/10',
    description: 'Inflated monthly stipends or daily payouts promised for 1–2 hours of simple tasks.',
  },
  {
    title: 'Sensitive Identity Theft',
    severity: 'HIGH RISK',
    tone: 'text-[#FF4D6A] border-[#FF4D6A]/35 bg-[#FF4D6A]/10',
    description: 'Premature demands for Aadhaar, PAN, SSN, passport scans, or banking OTP codes.',
  },
  {
    title: 'Guaranteed Offer Traps',
    severity: 'MEDIUM RISK',
    tone: 'text-[#F5A623] border-[#F5A623]/35 bg-[#F5A623]/10',
    description: 'Instant offer letters guaranteeing 100% placement without any technical screening.',
  },
];

export function LandingPage() {
  const [activeCapIndex, setActiveCapIndex] = useState(0);
  const activeCap = CAPABILITIES[activeCapIndex];

  return (
    <div id="top" className="min-h-screen flex flex-col bg-[#080B0E] text-[#F2F6F5] relative">
      <CursorSpotlightBackground />
      <Navbar />

      <main className="flex-1 relative z-10">
        {/* 1. HERO SECTION — EXPRESSIVE TYPOGRAPHY + INTERACTIVE DISSECTION LENS */}
        <section className="relative overflow-hidden border-b border-[#8F9FA6]/16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 pt-16 pb-20 lg:pt-24 lg:pb-28">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
              {/* Left Editorial Copy */}
              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4 }}
                className="lg:col-span-6 space-y-7"
              >
                <div className="inline-flex items-center gap-2.5 px-3 py-1 rounded-md bg-[#0E1318] border border-[#2EF2B8]/30 text-[11px] font-mono uppercase tracking-[0.14em] text-[#2EF2B8]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#C8FF3D]" />
                  <span>Recruitment Fraud Intelligence</span>
                </div>

                <h1 className="text-4xl sm:text-5xl lg:text-[60px] font-display font-bold tracking-[-0.03em] leading-[1.03] text-[#F2F6F5]">
                  Your First Line of Defense Against{' '}
                  <span className="text-gradient-mint">Recruitment Fraud.</span>
                </h1>

                <p className="text-base sm:text-lg text-[#8F9FA6] max-w-xl leading-relaxed">
                  Dissect job postings and internships with explainable heuristic signals before
                  sharing personal documents, resumes, or deposits.
                </p>

                <div className="flex flex-wrap items-center gap-3.5 pt-1">
                  <MagneticButton>
                    <Button
                      asChild
                      size="lg"
                      className="h-12 px-7 rounded-md bg-[#C8FF3D] hover:bg-[#2EF2B8] text-[#080B0E] font-semibold"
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
                    className="h-12 px-6 rounded-md border-[#8F9FA6]/30 bg-[#0E1318] hover:bg-[#141B22] hover:border-[#2EF2B8]/50 text-[#F2F6F5]"
                  >
                    <a href="#features">
                      Explore Protection
                      <ArrowRight className="w-4 h-4 text-[#2EF2B8]" />
                    </a>
                  </Button>
                </div>

                <div className="pt-2 flex flex-wrap items-center gap-2 text-xs">
                  <span className="text-[#8F9FA6] font-mono text-[11px] uppercase tracking-wider mr-1">
                    Choose Portal:
                  </span>
                  <Link
                    to="/login?role=student"
                    className="px-2.5 py-1 rounded border border-[#8F9FA6]/25 bg-[#0E1318] hover:border-[#2EF2B8]/60 text-[#F2F6F5] transition-colors"
                  >
                    Student / User Login
                  </Link>
                  <Link
                    to="/login?role=recruiter"
                    className="px-2.5 py-1 rounded border border-[#8F9FA6]/25 bg-[#0E1318] hover:border-[#2EF2B8]/60 text-[#F2F6F5] transition-colors"
                  >
                    Recruiter Login
                  </Link>
                  <Link
                    to="/login?role=admin"
                    className="px-2.5 py-1 rounded border border-[#8F9FA6]/25 bg-[#0E1318] hover:border-[#C8FF3D]/60 text-[#C8FF3D] transition-colors"
                  >
                    Admin Login
                  </Link>
                </div>

                <div className="pt-4 border-t border-[#8F9FA6]/16 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#8F9FA6]">
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#2EF2B8]" />
                    Direct Evidence Quotes
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#2EF2B8]" />
                    Student &amp; Job-Seeker Built
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-[#C8FF3D]" />
                    Client-Side Demo Engine
                  </span>
                </div>
              </motion.div>

              {/* Right Custom Interactive Visual: Signal Dissection Lens */}
              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: 0.08 }}
                className="lg:col-span-6"
              >
                <SignalDissectionVisual />
              </motion.div>
            </div>
          </div>
        </section>

        {/* 2. HAIRLINE DEMO TELEMETRY BAR */}
        <section className="border-b border-[#8F9FA6]/16 bg-[#0B1014]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
            <div className="grid grid-cols-1 md:grid-cols-12 divide-y md:divide-y-0 md:divide-x divide-[#8F9FA6]/14">
              <div className="md:col-span-3 py-7 md:pr-8 flex flex-col justify-center">
                <span className="text-[11px] font-mono uppercase tracking-[0.16em] text-[#C8FF3D]">
                  Illustrative Metrics
                </span>
                <p className="text-xs text-[#8F9FA6] mt-1 leading-relaxed">
                  Demo coverage benchmarks for this heuristic frontend prototype.
                </p>
              </div>
              <div className="md:col-span-3 py-7 md:px-8">
                <span className="text-[11px] font-mono uppercase tracking-wider text-[#8F9FA6]">
                  Opportunities Analysed
                </span>
                <p className="text-3xl font-display font-bold text-[#F2F6F5] mt-1.5 font-mono">
                  1,250+
                </p>
              </div>
              <div className="md:col-span-3 py-7 md:px-8">
                <span className="text-[11px] font-mono uppercase tracking-wider text-[#8F9FA6]">
                  Fraud Signals Tracked
                </span>
                <p className="text-3xl font-display font-bold text-[#2EF2B8] mt-1.5 font-mono">
                  45+ Rules
                </p>
              </div>
              <div className="md:col-span-3 py-7 md:pl-8">
                <span className="text-[11px] font-mono uppercase tracking-wider text-[#8F9FA6]">
                  Detection Pillars
                </span>
                <p className="text-3xl font-display font-bold text-[#F2F6F5] mt-1.5 font-mono">
                  06 Core
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 3. INTERACTIVE DETECTION CAPABILITIES EXPLORER (#features) */}
        <section id="features" className="py-24 border-b border-[#8F9FA6]/16 bg-[#080B0E]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.4 }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end mb-14"
            >
              <div className="lg:col-span-7">
                <span className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#2EF2B8]">
                  01 / Security Architecture
                </span>
                <h2 className="text-3xl sm:text-4xl font-display font-bold tracking-tight text-[#F2F6F5] mt-2">
                  Six interactive inspection engines built for clarity
                </h2>
              </div>
              <p className="lg:col-span-5 text-sm sm:text-base text-[#8F9FA6] leading-relaxed">
                Select any capability below to inspect how ScamShield differentiates deceptive
                signals from standard hiring practices.
              </p>
            </motion.div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Left Interactive Capability Index */}
              <div className="lg:col-span-5 divide-y divide-[#8F9FA6]/14 border-t border-b border-[#8F9FA6]/14">
                {CAPABILITIES.map((cap, idx) => {
                  const Icon = cap.icon;
                  const isActive = idx === activeCapIndex;
                  return (
                    <button
                      key={cap.id}
                      type="button"
                      onClick={() => setActiveCapIndex(idx)}
                      className={`w-full py-4 px-3 text-left flex items-center justify-between gap-4 transition-colors ${
                        isActive
                          ? 'bg-[#0E1318] border-l-2 border-l-[#2EF2B8]'
                          : 'hover:bg-[#0E1318]/50 border-l-2 border-l-transparent'
                      }`}
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <span className="font-mono text-xs text-[#2EF2B8]">{cap.num}</span>
                        <Icon
                          className={`w-4 h-4 shrink-0 ${
                            isActive ? 'text-[#C8FF3D]' : 'text-[#8F9FA6]'
                          }`}
                        />
                        <span
                          className={`text-sm font-medium truncate ${
                            isActive ? 'text-[#F2F6F5]' : 'text-[#8F9FA6]'
                          }`}
                        >
                          {cap.title}
                        </span>
                      </div>
                      <ArrowRight
                        className={`w-3.5 h-3.5 shrink-0 transition-transform ${
                          isActive ? 'text-[#2EF2B8] translate-x-0.5' : 'text-[#586972]'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>

              {/* Right Live Animated Specimen Panel */}
              <div className="lg:col-span-7">
                <motion.div
                  key={activeCap.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.22 }}
                  className="rounded-xl border border-[#8F9FA6]/20 bg-[#0E1318] p-6 sm:p-8 space-y-6"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-[#8F9FA6]/14">
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono text-xs px-2 py-0.5 rounded bg-[#141B22] border border-[#2EF2B8]/35 text-[#2EF2B8]">
                        LAYER {activeCap.num}
                      </span>
                      <h3 className="text-lg sm:text-xl font-display font-bold text-[#F2F6F5]">
                        {activeCap.title}
                      </h3>
                    </div>
                    <span className="font-mono text-xs text-[#C8FF3D]">
                      {activeCap.weightBadge}
                    </span>
                  </div>

                  <p className="text-sm text-[#8F9FA6] leading-relaxed">{activeCap.summary}</p>

                  <div className="space-y-3">
                    <div className="p-4 rounded-lg bg-[#080B0E] border border-[#FF4D6A]/30 space-y-1">
                      <span className="block text-[10px] font-mono uppercase tracking-wider text-[#FF4D6A]">
                        Flagged Anomaly Sample
                      </span>
                      <p className="text-xs font-mono text-[#F2F6F5] leading-relaxed">
                        {activeCap.sampleFlagged}
                      </p>
                    </div>

                    <div className="p-4 rounded-lg bg-[#080B0E] border border-[#2EF2B8]/30 space-y-1">
                      <span className="block text-[10px] font-mono uppercase tracking-wider text-[#2EF2B8]">
                        Standard Pattern Baseline
                      </span>
                      <p className="text-xs font-mono text-[#8F9FA6] leading-relaxed">
                        {activeCap.sampleNormal}
                      </p>
                    </div>
                  </div>

                  <div className="pt-2 flex items-center justify-between text-xs">
                    <span className="text-[#586972] font-mono">
                      PIPELINE STATUS: READY
                    </span>
                    <Progress
                      value={Math.round(((activeCapIndex + 1) / CAPABILITIES.length) * 100)}
                      className="w-32 h-1 bg-[#141B22] [&>[data-slot=progress-indicator]]:bg-[#2EF2B8]"
                    />
                  </div>
                </motion.div>
              </div>
            </div>
          </div>
        </section>

        {/* 4. METHODOLOGY — CONTRASTING LIGHT ICE-MINT BAND (#F2F6F5) */}
        <section id="how-it-works" className="py-24 bg-[#F2F6F5] text-[#080B0E] border-b border-[#080B0E]/12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-12 border-b border-[#080B0E]/14">
              <div className="max-w-2xl">
                <span className="text-[11px] font-mono font-semibold uppercase tracking-[0.18em] text-[#0D7A5F]">
                  02 / Methodology
                </span>
                <h2 className="text-3xl sm:text-4xl font-display font-bold tracking-tight text-[#080B0E] mt-2">
                  How ScamShield AI Works
                </h2>
              </div>
              <p className="text-sm text-[#3B4D54] max-w-sm">
                Three structured stages from opportunity intake to explainable threat verification.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#080B0E]/14 pt-2">
              {TIMELINE_STEPS.map((item, idx) => (
                <motion.div
                  key={item.step}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.35, delay: idx * 0.08 }}
                  className={`py-10 ${
                    idx === 0 ? 'md:pr-10' : idx === 1 ? 'md:px-10' : 'md:pl-10'
                  } space-y-4`}
                >
                  <span className="inline-block font-mono text-4xl font-bold text-[#0D7A5F]">
                    {item.step}
                  </span>
                  <h3 className="text-xl font-display font-bold text-[#080B0E]">{item.title}</h3>
                  <p className="text-sm text-[#3B4D54] leading-relaxed">{item.description}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* 5. COMMON FRAUD PATTERNS — STRUCTURED THREAT LEDGER */}
        <section className="py-24 bg-[#0B1014] border-b border-[#8F9FA6]/16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
              <div className="lg:col-span-5 space-y-5">
                <span className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#FF4D6A]">
                  03 / Threat Taxonomy
                </span>
                <h2 className="text-3xl sm:text-4xl font-display font-bold tracking-tight text-[#F2F6F5]">
                  Common Recruitment Fraud Indicators
                </h2>
                <p className="text-sm sm:text-base text-[#8F9FA6] leading-relaxed">
                  High-frequency deception tactics targeting students, recent graduates, and remote
                  applicants.
                </p>
                <div className="pt-2">
                  <Button
                    asChild
                    variant="outline"
                    size="sm"
                    className="rounded-md border-[#8F9FA6]/30 bg-[#0E1318] text-[#F2F6F5] hover:border-[#2EF2B8]/50 hover:bg-[#141B22]"
                  >
                    <Link to="/awareness">
                      Open Awareness Hub
                      <ArrowRight className="w-3.5 h-3.5 text-[#2EF2B8]" />
                    </Link>
                  </Button>
                </div>
              </div>

              <div className="lg:col-span-7 divide-y divide-[#8F9FA6]/14 border-t border-b border-[#8F9FA6]/14">
                {SCAM_RED_FLAGS.map((scam) => (
                  <div
                    key={scam.title}
                    className="py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1 max-w-lg">
                      <h3 className="text-base font-display font-semibold text-[#F2F6F5]">
                        {scam.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-[#8F9FA6] leading-relaxed">
                        {scam.description}
                      </p>
                    </div>
                    <span
                      className={`self-start sm:self-center shrink-0 text-[10px] font-mono font-semibold px-2.5 py-1 rounded border ${scam.tone}`}
                    >
                      {scam.severity}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 6. SAFETY PRINCIPLES & FAQ */}
        <section id="about" className="py-24 border-b border-[#8F9FA6]/16 bg-[#080B0E]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 space-y-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
              <div className="lg:col-span-6 space-y-4">
                <span className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#2EF2B8]">
                  04 / Responsible AI
                </span>
                <h2 className="text-3xl font-display font-bold tracking-tight text-[#F2F6F5]">
                  Built for transparency, ready for ML scale
                </h2>
                <p className="text-sm sm:text-base text-[#8F9FA6] leading-relaxed">
                  Students and early-career applicants face rising waves of fake remote
                  internships, fee scams, and credential phishing. ScamShield AI uses an isolated
                  client-side heuristic scoring service architected for Python FastAPI NLP/ML and
                  MongoDB integration.
                </p>
              </div>

              <div className="lg:col-span-6 divide-y divide-[#8F9FA6]/14 border-t border-b border-[#8F9FA6]/14">
                <div className="py-4 flex items-start gap-3 text-sm text-[#8F9FA6]">
                  <ShieldAlert className="w-4 h-4 text-[#F5A623] shrink-0 mt-1" />
                  <span>Never claims live external company verification where none ran.</span>
                </div>
                <div className="py-4 flex items-start gap-3 text-sm text-[#8F9FA6]">
                  <MailWarning className="w-4 h-4 text-[#C8FF3D] shrink-0 mt-1" />
                  <span>Quotes exact evidence directly from submitted job text and domains.</span>
                </div>
                <div className="py-4 flex items-start gap-3 text-sm text-[#8F9FA6]">
                  <ShieldCheck className="w-4 h-4 text-[#2EF2B8] shrink-0 mt-1" />
                  <span>Provides actionable defensive steps alongside every risk score.</span>
                </div>
              </div>
            </div>

            <div id="faq" className="pt-8 border-t border-[#8F9FA6]/16 grid grid-cols-1 lg:grid-cols-12 gap-12">
              <div className="lg:col-span-4">
                <span className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#C8FF3D]">
                  FAQ
                </span>
                <h2 className="text-2xl sm:text-3xl font-display font-bold tracking-tight text-[#F2F6F5] mt-2">
                  Frequently Asked Questions
                </h2>
              </div>

              <div className="lg:col-span-8">
                <Accordion
                  type="single"
                  collapsible
                  defaultValue="faq-0"
                  className="divide-y divide-[#8F9FA6]/14 border-t border-b border-[#8F9FA6]/14"
                >
                  {SUPPORT_FAQS.map((item, idx) => (
                    <AccordionItem key={item.q} value={`faq-${idx}`} className="border-none px-1">
                      <AccordionTrigger className="hover:no-underline py-5 text-left text-sm sm:text-base font-medium text-[#F2F6F5]">
                        {item.q}
                      </AccordionTrigger>
                      <AccordionContent className="text-xs sm:text-sm text-[#8F9FA6] leading-relaxed pb-5">
                        {item.a}
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              </div>
            </div>
          </div>
        </section>

        {/* 7. FINAL FUTURISTIC CTA BAND */}
        <section className="py-24 bg-[#0B1014]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
            <div className="rounded-xl border border-[#2EF2B8]/30 bg-[#0E1318] p-8 sm:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-8 space-y-5">
                <span className="inline-block px-2.5 py-1 rounded bg-[#C8FF3D]/12 border border-[#C8FF3D]/35 text-[#C8FF3D] text-[11px] font-mono uppercase tracking-wider">
                  Verify Before Applying
                </span>
                <h2 className="text-3xl sm:text-5xl font-display font-bold tracking-tight text-[#F2F6F5]">
                  Don&apos;t Apply Blindly. Verify First.
                </h2>
                <p className="text-sm sm:text-base text-[#8F9FA6] max-w-xl leading-relaxed">
                  Run a structured risk simulation on any job or internship posting before sharing
                  personal documents or paying any fee.
                </p>
                <div className="flex flex-wrap items-center gap-3.5 pt-2">
                  <MagneticButton>
                    <Button
                      asChild
                      size="lg"
                      className="h-11 px-6 rounded-md bg-[#C8FF3D] hover:bg-[#2EF2B8] text-[#080B0E] font-semibold"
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
                    className="h-11 px-6 rounded-md border-[#8F9FA6]/25 bg-[#080B0E] hover:bg-[#141B22] text-[#F2F6F5]"
                  >
                    <Link to="/dashboard">
                      Open Dashboard
                      <ArrowUpRight className="w-4 h-4 text-[#2EF2B8]" />
                    </Link>
                  </Button>
                </div>
              </div>

              <div className="hidden lg:block lg:col-span-4">
                <SculpturalVisual className="w-56 h-56 mx-auto" />
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
