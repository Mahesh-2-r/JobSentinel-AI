import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  CheckCircle2,
  FileText,
  Mail,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { MotionConfig, motion, useReducedMotion } from 'motion/react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

type ScanMode = 'fake' | 'genuine';

interface HighlightLineSpec {
  id: string;
  prefix: string;
  phrase: string;
  suffix: string;
  tag: string;
  triggerMs: number;
}

interface ScanScenario {
  mode: ScanMode;
  roleTitle: string;
  companyName: string;
  recruiterEmail: string;
  stipendLabel: string;
  introLine: string;
  lines: HighlightLineSpec[];
  targetScore: number;
  stampLabel: 'HIGH RISK' | 'LOW RISK';
  riskTierLabel: string;
  summaryText: string;
}

const FAKE_SCENARIO: ScanScenario = {
  mode: 'fake',
  roleTitle: 'Remote Data Entry & Growth Intern',
  companyName: 'QuickEarn Talent Hub',
  recruiterEmail: 'hr.quickearn.desk@gmail.com',
  stipendLabel: '₹50,000 / month',
  introLine: 'Immediate remote onboarding open for college students across all branches.',
  lines: [
    {
      id: 'fake-1',
      prefix: 'Compensation: Earn ',
      phrase: '₹50,000/month for 2 hours',
      suffix: ' of daily work from home.',
      tag: 'Unrealistic Pay',
      triggerMs: 750,
    },
    {
      id: 'fake-2',
      prefix: 'Selection: ',
      phrase: 'No interview needed',
      suffix: ' — offer letter issued instantly on WhatsApp.',
      tag: 'No Screening',
      triggerMs: 1650,
    },
    {
      id: 'fake-3',
      prefix: 'Onboarding step: ',
      phrase: 'Pay ₹999 registration fee',
      suffix: ' via UPI for verification kit.',
      tag: 'Upfront Fee Trap',
      triggerMs: 2550,
    },
  ],
  targetScore: 92,
  stampLabel: 'HIGH RISK',
  riskTierLabel: 'High Risk Detected',
  summaryText: '3 major scam cues flagged — upfront fee request & unverified recruiter domain.',
};

const GENUINE_SCENARIO: ScanScenario = {
  mode: 'genuine',
  roleTitle: 'Frontend Engineering Intern (React)',
  companyName: 'Northstar Systems Pvt. Ltd.',
  recruiterEmail: 'careers@northstarsystems.in',
  stipendLabel: '₹25,000 / month',
  introLine: '6-month internship with engineering mentorship and structured evaluation.',
  lines: [
    {
      id: 'gen-1',
      prefix: 'Stipend & Schedule: ',
      phrase: '₹25,000/month full-time',
      suffix: ' paid internship with official offer letter.',
      tag: 'Realistic Stipend',
      triggerMs: 750,
    },
    {
      id: 'gen-2',
      prefix: 'Hiring Process: ',
      phrase: '2-round technical interview',
      suffix: ' plus assignment review with team lead.',
      tag: 'Proper Screening',
      triggerMs: 1650,
    },
    {
      id: 'gen-3',
      prefix: 'Contact & Policy: Apply via ',
      phrase: 'careers@northstarsystems.in',
      suffix: ' — zero fees charged.',
      tag: 'Verified Domain',
      triggerMs: 2550,
    },
  ],
  targetScore: 14,
  stampLabel: 'LOW RISK',
  riskTierLabel: 'Low Risk Verified',
  summaryText: 'No payment requests or urgency traps detected in sample posting.',
};

const SCAN_SWEEP_MS = 3150;
const METER_END_MS = 4300;
const STAMP_MS = 4350;

function HeroLiveScanInner() {
  const prefersReduced = useReducedMotion();
  const [mode, setMode] = useState<ScanMode>('fake');
  const [runId, setRunId] = useState(0);

  const scenario = mode === 'fake' ? FAKE_SCENARIO : GENUINE_SCENARIO;
  const isFake = mode === 'fake';

  const [revealedCount, setRevealedCount] = useState(() =>
    prefersReduced ? scenario.lines.length : 0
  );
  const [score, setScore] = useState(() => (prefersReduced ? scenario.targetScore : 0));
  const [stampLanded, setStampLanded] = useState(() => Boolean(prefersReduced));
  const [scanDone, setScanDone] = useState(() => Boolean(prefersReduced));

  useEffect(() => {
    if (prefersReduced) {
      setRevealedCount(scenario.lines.length);
      setScore(scenario.targetScore);
      setStampLanded(true);
      setScanDone(true);
      return;
    }

    setRevealedCount(0);
    setScore(0);
    setStampLanded(false);
    setScanDone(false);

    const timers: number[] = [];

    scenario.lines.forEach((line, idx) => {
      timers.push(
        window.setTimeout(() => {
          setRevealedCount(idx + 1);
        }, line.triggerMs)
      );
    });

    // Smoothly climb score from 0 -> targetScore between t=400ms and t=4300ms
    const meterStart = 400;
    const meterDuration = METER_END_MS - meterStart;
    let rafId = 0;

    const startTimer = window.setTimeout(() => {
      const origin = performance.now();
      const step = (now: number) => {
        const elapsed = now - origin;
        const progress = Math.min(1, elapsed / meterDuration);
        // Slightly faster rise near 30/60 transitions then settle smoothly
        const eased = 1 - Math.pow(1 - progress, 2.2);
        setScore(Math.round(scenario.targetScore * eased));
        if (progress < 1) {
          rafId = requestAnimationFrame(step);
        }
      };
      rafId = requestAnimationFrame(step);
    }, meterStart);

    timers.push(startTimer);

    timers.push(
      window.setTimeout(() => {
        setStampLanded(true);
        setScanDone(true);
      }, STAMP_MS)
    );

    return () => {
      timers.forEach((t) => window.clearTimeout(t));
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [mode, runId, prefersReduced, scenario]);

  const handleReplay = () => {
    setRunId((n) => n + 1);
  };

  const handleToggleGenuine = () => {
    setMode((prev) => (prev === 'fake' ? 'genuine' : 'fake'));
    setRunId((n) => n + 1);
  };

  // Three cross-faded color zones controlled purely via opacity
  const greenOpacity = score < 30 ? 1 : 0;
  const amberOpacity = score >= 30 && score < 60 ? 1 : 0;
  const redOpacity = score >= 60 ? 1 : 0;
  const meterRatio = Math.max(0, Math.min(1, score / 100));

  return (
    <div className="relative">
      {/* Subtle architectural navy backplate */}
      <div
        aria-hidden="true"
        className="absolute -inset-2.5 sm:-inset-3.5 rounded-3xl bg-[#101B36]/[0.045] dark:bg-[#315EF5]/[0.08] border border-[#E2E8F0] -z-10"
      />

      <Card className="overflow-hidden border-[#CBD5E1] bg-white">
        {/* Header Bar with Explicit Demo Label + Replay & Genuine Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1E2E54] bg-[#101B36] px-4 py-3.5 sm:px-5 text-white">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#315EF5]/25 border border-[#315EF5]/50">
              <FileText className="w-4 h-4 text-[#93C5FD]" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-xs sm:text-sm font-bold tracking-tight text-white">
                  Live Document Scan
                </p>
                <Badge className="border-[#315EF5]/60 bg-[#315EF5]/25 text-white font-mono text-[10px] px-2 py-0">
                  Demo Example
                </Badge>
              </div>
              <p className="font-mono text-[10px] text-slate-300 truncate">
                {isFake
                  ? 'Sample Fake Internship Inspection (~5s)'
                  : 'Sample Genuine Internship Inspection (~5s)'}
              </p>
            </div>
          </div>

          {/* Controls: Genuine post toggle + Replay scan button */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              role="switch"
              aria-checked={!isFake}
              onClick={handleToggleGenuine}
              className="inline-flex items-center gap-2 rounded-lg border border-white/20 bg-white/10 px-2.5 py-1.5 text-[11px] font-semibold text-white transition-[transform,background-color] duration-150 hover:bg-white/20 active:scale-[0.96] motion-reduce:transform-none cursor-pointer"
            >
              <span
                aria-hidden="true"
                className={`relative inline-flex h-4 w-7 items-center rounded-full ${
                  !isFake ? 'bg-[#16A36A]' : 'bg-slate-600'
                }`}
              >
                <span
                  className={`inline-block h-3 w-3 rounded-full bg-white dark:bg-white transition-transform duration-200 ${
                    !isFake ? 'translate-x-3.5' : 'translate-x-0.5'
                  }`}
                />
              </span>
              <span>Genuine post</span>
            </button>

            <button
              type="button"
              onClick={handleReplay}
              aria-label="Replay live scan animation"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#315EF5] bg-[#315EF5] px-2.5 py-1.5 text-[11px] font-semibold text-white transition-[transform,background-color] duration-150 hover:bg-[#254EDB] active:scale-[0.96] motion-reduce:transform-none cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Replay scan</span>
            </button>
          </div>
        </div>

        {/* Document Card Body */}
        <div className="p-4 sm:p-6 space-y-5">
          {/* Document Header + Metadata */}
          <div className="relative overflow-hidden rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] p-4 sm:p-5 space-y-4">
            {/* Bright Blue Scan Line moving cleanly from top to bottom once per run */}
            {!prefersReduced && !scanDone && (
              <motion.div
                key={`scan-beam-${mode}-${runId}`}
                aria-hidden="true"
                initial={{ y: '-12%', opacity: 0 }}
                animate={{
                  y: ['-12%', '104%'],
                  opacity: [0, 1, 1, 0],
                }}
                transition={{
                  duration: SCAN_SWEEP_MS / 1000,
                  ease: [0.22, 0.61, 0.36, 1],
                  times: [0, 0.08, 0.9, 1],
                }}
                className="pointer-events-none absolute inset-0 z-20"
              >
                <div className="h-1.5 w-full bg-[#315EF5]" />
                <div className="h-12 w-full bg-linear-to-b from-[#315EF5]/22 to-transparent" />
              </motion.div>
            )}

            {/* Document Top Meta */}
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E2E8F0] pb-3.5">
              <div className="space-y-1 min-w-0">
                <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                  Posted Opportunity Document · {scenario.stipendLabel}
                </span>
                <h3 className="text-base sm:text-lg font-extrabold text-[#101B36] leading-snug">
                  {scenario.roleTitle}
                </h3>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#475569]">
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <Building2 className="w-3.5 h-3.5 text-[#315EF5]" />
                    {scenario.companyName}
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-mono text-[11px]">
                    <Mail className="w-3.5 h-3.5 text-[#64748B]" />
                    {scenario.recruiterEmail}
                  </span>
                </div>
              </div>
            </div>

            <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
              {scenario.introLine}
            </p>

            {/* Three Highlighted Document Clauses + Side (Desktop) / Below (Mobile) Pop-Out Tags */}
            <div className="space-y-3">
              {scenario.lines.map((line, index) => {
                const isRevealed = revealedCount > index;

                return (
                  <div
                    key={line.id}
                    className="flex flex-col gap-2 rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-3 md:flex-row md:items-center md:justify-between md:gap-4"
                  >
                    <p className="text-xs sm:text-sm leading-relaxed text-[#101B36] min-w-0 flex-1">
                      <span>{line.prefix}</span>
                      <span className="relative inline-block mx-0.5 align-baseline">
                        <motion.span
                          aria-hidden="true"
                          initial={false}
                          animate={{
                            scaleX: isRevealed ? 1 : 0,
                            opacity: isRevealed ? 1 : 0,
                          }}
                          transition={
                            prefersReduced
                              ? { duration: 0 }
                              : { type: 'spring', stiffness: 300, damping: 24 }
                          }
                          style={{ transformOrigin: 'left' }}
                          className={`absolute inset-0 rounded px-1 border-b-2 ${
                            isFake
                              ? 'bg-[#FEE2E2] border-[#E5484D] dark:bg-[#E5484D]/25 dark:border-[#F87171]'
                              : 'bg-[#DCFCE7] border-[#16A36A] dark:bg-[#16A36A]/22 dark:border-[#4ADE80]'
                          }`}
                        />
                        <span
                          className={`relative z-10 px-1 font-bold transition-opacity duration-200 ${
                            isRevealed
                              ? isFake
                                ? 'text-[#991B1B]'
                                : 'text-[#065F46]'
                              : 'text-[#101B36]'
                          }`}
                        >
                          {line.phrase}
                        </span>
                      </span>
                      <span>{line.suffix}</span>
                    </p>

                    {/* Warning / Verified Tag beside phrase on desktop (md+), below on mobile */}
                    <div className="shrink-0 self-start md:self-center min-h-[26px] flex items-center">
                      <motion.div
                        initial={
                          prefersReduced
                            ? { opacity: 1, scale: 1, x: 0, y: 0 }
                            : { opacity: 0, scale: 0.72, x: 24, y: 8 }
                        }
                        animate={
                          isRevealed
                            ? { opacity: 1, scale: 1, x: 0, y: 0 }
                            : prefersReduced
                            ? { opacity: 1, scale: 1, x: 0, y: 0 }
                            : { opacity: 0, scale: 0.72, x: 24, y: 8 }
                        }
                        transition={
                          prefersReduced
                            ? { duration: 0 }
                            : { type: 'spring', stiffness: 380, damping: 18 }
                        }
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold whitespace-nowrap ${
                          isFake
                            ? 'border-[#FECDCA] bg-[#FEF3F2] text-[#E5484D]'
                            : 'border-[#ABEFC6] bg-[#ECFDF3] text-[#16A36A]'
                        }`}
                      >
                        {isFake ? (
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                        ) : (
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        )}
                        <span>{line.tag}</span>
                      </motion.div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Large Risk Meter Section (Green -> Amber -> Red cross-faded opacity layers + Bouncing Stamp) */}
          <div className="relative rounded-xl border border-[#E2E8F0] bg-[#F6F8FC] p-4 sm:p-5 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-0.5 min-w-0">
                <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                  Live Risk Assessment Score
                </p>
                <div className="relative h-7 w-56 sm:w-64">
                  {/* Cross-fading status labels (opacity only) */}
                  <span
                    className="absolute inset-0 inline-flex items-center gap-1.5 text-sm sm:text-base font-bold text-[#16A36A] transition-opacity duration-200"
                    style={{ opacity: greenOpacity }}
                  >
                    <ShieldCheck className="w-4 h-4 shrink-0" />
                    {score === 0 && !scanDone ? 'Scanning Signals...' : 'Low Risk Zone (0–29)'}
                  </span>
                  <span
                    className="absolute inset-0 inline-flex items-center gap-1.5 text-sm sm:text-base font-bold text-[#B45309] transition-opacity duration-200"
                    style={{ opacity: amberOpacity }}
                  >
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    Medium Risk Zone (30–59)
                  </span>
                  <span
                    className="absolute inset-0 inline-flex items-center gap-1.5 text-sm sm:text-base font-bold text-[#E5484D] transition-opacity duration-200"
                    style={{ opacity: redOpacity }}
                  >
                    <ShieldAlert className="w-4 h-4 shrink-0" />
                    {scenario.riskTierLabel}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-3">
                {/* Large numeric readout */}
                <div className="relative h-10 w-24 text-right font-mono text-3xl sm:text-4xl font-extrabold tabular-nums">
                  <span
                    className="absolute inset-0 text-[#16A36A] transition-opacity duration-200"
                    style={{ opacity: greenOpacity }}
                  >
                    {score}
                    <span className="text-sm font-medium text-[#64748B]">/100</span>
                  </span>
                  <span
                    className="absolute inset-0 text-[#B45309] transition-opacity duration-200"
                    style={{ opacity: amberOpacity }}
                  >
                    {score}
                    <span className="text-sm font-medium text-[#64748B]">/100</span>
                  </span>
                  <span
                    className="absolute inset-0 text-[#E5484D] transition-opacity duration-200"
                    style={{ opacity: redOpacity }}
                  >
                    {score}
                    <span className="text-sm font-medium text-[#64748B]">/100</span>
                  </span>
                </div>

                {/* Bouncing HIGH RISK / LOW RISK Stamp */}
                <div className="min-w-[116px] flex justify-end">
                  <motion.div
                    initial={
                      prefersReduced
                        ? { opacity: 1, scale: 1, rotate: -4, y: 0 }
                        : { opacity: 0, scale: 2.15, rotate: -16, y: -22 }
                    }
                    animate={
                      stampLanded
                        ? { opacity: 1, scale: 1, rotate: -4, y: 0 }
                        : prefersReduced
                        ? { opacity: 1, scale: 1, rotate: -4, y: 0 }
                        : { opacity: 0, scale: 2.15, rotate: -16, y: -22 }
                    }
                    transition={
                      prefersReduced
                        ? { duration: 0 }
                        : { type: 'spring', stiffness: 460, damping: 16, mass: 0.9 }
                    }
                    className={`rounded-lg border-2 px-3 py-1.5 font-mono text-xs sm:text-sm font-extrabold uppercase tracking-wider select-none ${
                      isFake
                        ? 'border-[#E5484D] bg-[#FEF3F2] text-[#E5484D]'
                        : 'border-[#16A36A] bg-[#ECFDF3] text-[#16A36A]'
                    }`}
                  >
                    {scenario.stampLabel}
                  </motion.div>
                </div>
              </div>
            </div>

            {/* Large Track with 3 Opacity Cross-Faded scaleX Color Layers (Green -> Amber -> Red) */}
            <div className="relative h-4 w-full overflow-hidden rounded-full bg-[#E2E8F0]">
              <div
                className="absolute inset-0 h-full w-full rounded-full bg-[#16A36A] transition-opacity duration-200"
                style={{
                  transform: `scaleX(${meterRatio})`,
                  transformOrigin: 'left',
                  opacity: greenOpacity,
                }}
              />
              <div
                className="absolute inset-0 h-full w-full rounded-full bg-[#F2A93B] transition-opacity duration-200"
                style={{
                  transform: `scaleX(${meterRatio})`,
                  transformOrigin: 'left',
                  opacity: amberOpacity,
                }}
              />
              <div
                className="absolute inset-0 h-full w-full rounded-full bg-[#E5484D] transition-opacity duration-200"
                style={{
                  transform: `scaleX(${meterRatio})`,
                  transformOrigin: 'left',
                  opacity: redOpacity,
                }}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#475569]">
              <span>{scenario.summaryText}</span>
              <span className="font-mono text-[10px] text-[#64748B]">
                0–29 Low · 30–59 Medium · 60–100 High
              </span>
            </div>
          </div>

          {/* Demo Footer Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8F0] pt-3 text-xs">
            <span className="text-[#64748B]">
              Demo example — paste any real job posting to run your own scan.
            </span>
            <Link
              to="/scan"
              className="inline-flex items-center gap-1 font-semibold text-[#315EF5] hover:underline shrink-0"
            >
              Open Full Scanner
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </Card>
    </div>
  );
}

export function HeroPreviewCard() {
  return (
    <MotionConfig reducedMotion="user">
      <HeroLiveScanInner />
    </MotionConfig>
  );
}
