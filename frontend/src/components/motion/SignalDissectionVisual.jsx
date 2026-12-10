import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useSpring } from 'motion/react';
import { AlertTriangle, ArrowUpRight, CheckCircle2, Crosshair, ShieldAlert } from 'lucide-react';
import { Gauge } from '@/components/ui/gauge';
import { StatusIndicator } from '@/components/ui/status-indicator';
import { ContinuousTabs } from '@/components/common/continuous-tabs';
import { usePointerCapability } from '@/hooks/usePointerCapability';

const SPECIMENS = {
  suspicious: {
    id: 'suspicious',
    tabLabel: 'Intercepted Scam (78)',
    company: 'NovaTech Solutions',
    role: 'Frontend Developer Intern',
    score: 78,
    level: 'HIGH RISK',
    statusState: 'down',
    badgeClass: 'bg-[var(--risk-high-bg)] text-[var(--risk-high)] border-[var(--risk-high-border)]',
    signals: [
      {
        id: 'domain',
        tag: '01 · FREE WEBMAIL',
        token: 'hr.novatech.careers@gmail.com',
        severity: 'High',
        weight: '+20 pts',
        reason: 'Outreach originates from a free Gmail inbox rather than an official corporate domain.',
        color: 'var(--risk-high)',
      },
      {
        id: 'salary',
        tag: '02 · PAY RATIO',
        token: 'Rs. 90,000/mo · 2 hrs/day',
        severity: 'Medium',
        weight: '+16 pts',
        reason: 'Stipend claim exceeds market norm for an entry-level 2-hour daily remote role.',
        color: 'var(--risk-medium)',
      },
      {
        id: 'fee',
        tag: '03 · UPFRONT FEE',
        token: 'Rs. 1,499 refundable onboarding kit',
        severity: 'High',
        weight: '+26 pts',
        reason: 'Explicit payment demand detected prior to offer verification.',
        color: 'var(--risk-high)',
      },
      {
        id: 'pii',
        tag: '04 · KYC HARVEST',
        token: 'Upload Aadhaar + PAN scan before interview',
        severity: 'Medium',
        weight: '+16 pts',
        reason: 'Requests government identity documents prematurely via external link.',
        color: 'var(--risk-medium)',
      },
    ],
  },
  verified_style: {
    id: 'verified_style',
    tabLabel: 'Standard Role (14)',
    company: 'Northstar FinTech Labs',
    role: 'Frontend Engineering Intern',
    score: 14,
    level: 'LOW RISK',
    statusState: 'active',
    badgeClass: 'bg-[var(--risk-low-bg)] text-[var(--risk-low)] border-[var(--risk-low-border)]',
    signals: [
      {
        id: 'domain',
        tag: '01 · DOMAIN MATCH',
        token: 'ananya@northstarfintech.com',
        severity: 'Low',
        weight: '+4 pts',
        reason: 'Recruiter email matches the submitted HTTPS corporate domain.',
        color: 'var(--risk-low)',
      },
      {
        id: 'salary',
        tag: '02 · MARKET NORMAL',
        token: 'Rs. 30,000/mo · 40 hrs/week',
        severity: 'None',
        weight: '0 pts',
        reason: 'Stipend aligns proportionally with full-time internship expectations.',
        color: 'var(--risk-low)',
      },
      {
        id: 'fee',
        tag: '03 · NO FEE DEMAND',
        token: 'No security deposit or training fee',
        severity: 'None',
        weight: '0 pts',
        reason: 'No financial transaction keywords present in application terms.',
        color: 'var(--risk-low)',
      },
      {
        id: 'pii',
        tag: '04 · INTERVIEW FLOW',
        token: 'Technical screen + portfolio review',
        severity: 'Low',
        weight: '+10 pts',
        reason: 'Standard engineering interview process without premature KYC capture.',
        color: 'var(--brand-primary)',
      },
    ],
  },
};

/**
 * Custom Forensic Pattern Dissection Canvas (Landing Hero Visual)
 * Inspects an intercepted job posting inline and exposes risk tokens cleanly.
 */
export function SignalDissectionVisual() {
  const [specimenKey, setSpecimenKey] = useState('suspicious');
  const [activeSignalIdx, setActiveSignalIdx] = useState(0);
  const canTrack = usePointerCapability();
  const prefersReduced = useReducedMotion();
  const containerRef = useRef(null);

  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const sx = useSpring(px, { stiffness: 160, damping: 24 });
  const sy = useSpring(py, { stiffness: 160, damping: 24 });

  const specimen = SPECIMENS[specimenKey];
  const activeSignal = specimen.signals[activeSignalIdx] || specimen.signals[0];

  const handleMove = (e) => {
    if (!canTrack || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    px.set(((e.clientX - rect.left) / rect.width - 0.5) * 8);
    py.set(((e.clientY - rect.top) / rect.height - 0.5) * 8);
  };

  const handleLeave = () => {
    px.set(0);
    py.set(0);
  };

  return (
    <motion.div
      ref={containerRef}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      style={canTrack ? { x: sx, y: sy } : undefined}
      className="relative rounded-xl border border-[var(--border-strong)] bg-card overflow-hidden interactive-card"
    >
      {/* Top Signal Calibration Strip */}
      <div className="px-4 sm:px-5 py-3 border-b border-border bg-[var(--bg-sidebar)] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Crosshair className="w-3.5 h-3.5 text-[var(--brand-secondary)]" />
          <span className="text-[11px] font-mono uppercase tracking-wider text-foreground">
            SIGNAL DISSECTION LENS
          </span>
        </div>

        <ContinuousTabs
          tabs={[
            { id: 'suspicious', label: SPECIMENS.suspicious.tabLabel },
            { id: 'verified_style', label: SPECIMENS.verified_style.tabLabel },
          ]}
          activeId={specimenKey}
          onChange={(id) => {
            setSpecimenKey(id);
            setActiveSignalIdx(0);
          }}
        />
      </div>

      {/* Signature Scan Sweep on Mount / Specimen Switch */}
      {!prefersReduced && (
        <motion.div
          key={`sweep-${specimenKey}`}
          aria-hidden="true"
          initial={{ top: '8%', opacity: 0.9 }}
          animate={{ top: '98%', opacity: 0 }}
          transition={{ duration: 1.05, ease: [0.22, 1, 0.36, 1] }}
          className="pointer-events-none absolute inset-x-0 h-[2px] z-20 bg-gradient-to-r from-transparent via-[var(--brand-primary)] to-transparent shadow-[0_0_12px_var(--brand-primary)]"
        />
      )}

      {/* Main Intercepted Brief + Live Gauge Split */}
      <AnimatePresence mode="wait">
        <motion.div
          key={specimenKey}
          initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -4 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          className="p-5 sm:p-6 space-y-5"
        >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-border">
          <div className="space-y-1.5 min-w-0">
            <div className="flex items-center gap-2">
              <StatusIndicator state={specimen.statusState} size="sm" />
              <span className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
                {specimen.company}
              </span>
            </div>
            <h3 className="text-lg font-display font-bold text-foreground truncate">
              {specimen.role}
            </h3>
            <span
              className={`inline-flex items-center px-2.5 py-0.5 rounded border text-[10px] font-mono font-semibold uppercase tracking-wider ${specimen.badgeClass}`}
            >
              {specimen.level} · {specimen.score}/100
            </span>
          </div>

          <div className="shrink-0 self-start sm:self-center">
            <Gauge
              value={specimen.score}
              size={104}
              strokeWidth={9}
              gapPercent={4}
              showValue
              unit="/100"
              primary={{ 0: 'var(--risk-low)', 31: 'var(--risk-medium)', 61: 'var(--risk-high)' }}
              secondary="var(--chart-track)"
              className={{ textClassName: 'text-foreground font-display font-bold' }}
            />
          </div>
        </div>

        {/* Clickable Interactive Signal Tokens */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-[11px] font-mono text-muted-foreground">
            <span>EXTRACTED PHRASE VECTORS (SELECT TO INSPECT)</span>
            <span className="text-[var(--brand-primary)]">4 SIGNALS</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {specimen.signals.map((sig, idx) => {
              const isSelected = idx === activeSignalIdx;
              return (
                <button
                  key={sig.id}
                  type="button"
                  onClick={() => setActiveSignalIdx(idx)}
                  className={`text-left p-3 rounded-lg border transition-colors ${
                    isSelected
                      ? 'bg-secondary border-[var(--brand-primary)]/60'
                      : 'bg-background/70 border-border hover:border-[var(--border-strong)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                    <span style={{ color: sig.color }}>{sig.tag}</span>
                    <span className="text-foreground font-semibold">{sig.weight}</span>
                  </div>
                  <p className="text-xs font-medium text-foreground mt-1 truncate">{sig.token}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Active Dissection Evidence Output */}
        <motion.div
          key={`${specimenKey}-${activeSignal.id}`}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18 }}
          className="p-4 rounded-lg bg-background border-l-2 space-y-1.5"
          style={{ borderLeftColor: activeSignal.color }}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-foreground">
              {specimenKey === 'suspicious' ? (
                <ShieldAlert className="w-3.5 h-3.5 text-[var(--risk-high)]" />
              ) : (
                <CheckCircle2 className="w-3.5 h-3.5 text-[var(--brand-primary)]" />
              )}
              Pattern Finding: {activeSignal.tag}
            </span>
            <span className="text-[11px] font-mono text-[var(--brand-secondary)]">{activeSignal.weight}</span>
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed">{activeSignal.reason}</p>
        </motion.div>

        <div className="pt-2 border-t border-border flex items-center justify-between text-[11px] text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 text-[var(--risk-medium)]" />
            Indicative demo simulation
          </span>
          <Link
            to="/analyze"
            className="text-[var(--brand-secondary)] hover:text-[var(--brand-primary)] font-mono font-semibold inline-flex items-center gap-1"
          >
            OPEN ANALYZER
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>
        </motion.div>
      </AnimatePresence>
    </motion.div>
  );
}
