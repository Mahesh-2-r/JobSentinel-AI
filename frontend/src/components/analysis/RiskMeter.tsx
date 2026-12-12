import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { AlertTriangle, HelpCircle, ShieldAlert, ShieldCheck } from 'lucide-react';
import type { OverallAssessmentTier, RiskLevel } from '@/types/analysis.types';
import { getAssessmentTierMeta } from '@/utils/risk';

interface RiskMeterProps {
  riskLevel: RiskLevel;
  riskScore: number;
  assessmentTier?: OverallAssessmentTier;
  uncertaintyNote?: string | null;
}

export function RiskMeter({
  riskLevel,
  riskScore,
  assessmentTier,
  uncertaintyNote,
}: RiskMeterProps) {
  const prefersReduced = useReducedMotion();
  const tierMeta = getAssessmentTierMeta(assessmentTier, riskLevel);
  const clampedScore = Math.max(0, Math.min(100, riskScore));
  const [displayScore, setDisplayScore] = useState(() =>
    prefersReduced ? clampedScore : 0
  );

  useEffect(() => {
    if (prefersReduced) {
      setDisplayScore(clampedScore);
      return;
    }

    let rafId = 0;
    const durationMs = 550;
    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayScore(Math.round(clampedScore * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [clampedScore, prefersReduced]);

  const StatusIcon =
    tierMeta.tier === 'High concern'
      ? ShieldAlert
      : tierMeta.tier === 'Moderate concern'
      ? AlertTriangle
      : tierMeta.tier === 'Insufficient information'
      ? HelpCircle
      : ShieldCheck;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div
            className={`flex h-12 w-12 items-center justify-center rounded-xl border ${tierMeta.badgeClass}`}
          >
            <StatusIcon className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-[var(--text-muted)]">Overall Concern Level</p>
            <p className="text-2xl font-extrabold text-[var(--text-primary)]">
              {tierMeta.label}
            </p>
          </div>
        </div>

        <div className="text-right">
          <p className="font-mono text-2xl font-bold text-[var(--text-primary)] tabular-nums">
            {displayScore}
            <span className="text-sm font-normal text-[var(--text-muted)]">/100</span>
          </p>
          <p className="text-[11px] text-[var(--text-muted)]">
            Indicator index
          </p>
        </div>
      </div>

      {/* Horizontal Risk Meter animated with GPU scaleX transform */}
      <div className="space-y-2">
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--border-subtle)]">
          <motion.div
            initial={{ scaleX: prefersReduced ? clampedScore / 100 : 0 }}
            animate={{ scaleX: clampedScore / 100 }}
            transition={
              prefersReduced
                ? { duration: 0 }
                : { duration: 0.6, ease: [0.22, 1, 0.36, 1] }
            }
            style={{ transformOrigin: 'left', backgroundColor: tierMeta.color }}
            className="h-full w-full rounded-full"
          />
        </div>

        <div className="grid grid-cols-3 gap-2 text-center text-[11px]">
          <div className="rounded-lg border border-[var(--status-low-border)] bg-[var(--status-low-bg)] py-1.5 px-2">
            <span className="block font-mono font-bold text-[var(--status-low)]">0–29</span>
            <span className="text-[var(--text-secondary)]">Low concern</span>
          </div>
          <div className="rounded-lg border border-[var(--status-medium-border)] bg-[var(--status-medium-bg)] py-1.5 px-2">
            <span className="block font-mono font-bold text-[#B45309] dark:text-[#FBBF24]">30–64</span>
            <span className="text-[var(--text-secondary)]">Moderate concern</span>
          </div>
          <div className="rounded-lg border border-[var(--status-high-border)] bg-[var(--status-high-bg)] py-1.5 px-2">
            <span className="block font-mono font-bold text-[#DC2626] dark:text-[#F87171]">65–100</span>
            <span className="text-[var(--text-secondary)]">High concern</span>
          </div>
        </div>
      </div>

      <p className={`rounded-xl border p-3.5 text-xs leading-relaxed ${tierMeta.badgeClass}`}>
        {uncertaintyNote || tierMeta.summary}
      </p>
    </div>
  );
}
