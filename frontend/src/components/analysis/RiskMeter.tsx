import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { AlertTriangle, ShieldAlert, ShieldCheck } from 'lucide-react';
import type { RiskLevel } from '@/types/analysis.types';
import { getRiskMeta } from '@/utils/risk';

interface RiskMeterProps {
  riskLevel: RiskLevel;
  riskScore: number;
  demoConfidence: number;
}

export function RiskMeter({ riskLevel, riskScore, demoConfidence }: RiskMeterProps) {
  const prefersReduced = useReducedMotion();
  const meta = getRiskMeta(riskLevel);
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
    const durationMs = 600;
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
    riskLevel === 'High'
      ? ShieldAlert
      : riskLevel === 'Medium'
      ? AlertTriangle
      : ShieldCheck;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div
            className={`flex h-12 w-12 items-center justify-center rounded-xl border ${
              riskLevel === 'High'
                ? 'bg-[#FEF3F2] border-[#FECDCA] text-[#E5484D]'
                : riskLevel === 'Medium'
                ? 'bg-[#FFFAEB] border-[#FEDF89] text-[#B45309]'
                : 'bg-[#ECFDF3] border-[#ABEFC6] text-[#16A36A]'
            }`}
          >
            <StatusIcon className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-[#64748B]">Risk Assessment</p>
            <p className="text-2xl font-extrabold text-[#101B36]">{meta.label}</p>
          </div>
        </div>

        <div className="text-right">
          <p className="font-mono text-2xl font-bold text-[#101B36] tabular-nums">
            {displayScore}
            <span className="text-sm font-normal text-[#64748B]">/100</span>
          </p>
          <p className="font-mono text-[11px] text-[#64748B]">
            Demo confidence: {demoConfidence}%
          </p>
        </div>
      </div>

      {/* Horizontal Risk Meter animated strictly with GPU scaleX transform */}
      <div className="space-y-2">
        <div className="h-3 w-full overflow-hidden rounded-full bg-[#E2E8F0]">
          <motion.div
            initial={{ scaleX: prefersReduced ? clampedScore / 100 : 0 }}
            animate={{ scaleX: clampedScore / 100 }}
            transition={
              prefersReduced
                ? { duration: 0 }
                : { duration: 0.65, ease: [0.22, 1, 0.36, 1] }
            }
            style={{ transformOrigin: 'left', backgroundColor: meta.color }}
            className="h-full w-full rounded-full"
          />
        </div>

        <div className="grid grid-cols-3 gap-2 text-center text-[11px]">
          <div className="rounded-lg border border-[#ABEFC6] bg-[#ECFDF3] py-1.5 px-2">
            <span className="block font-mono font-bold text-[#16A36A]">0–29</span>
            <span className="text-[#475569]">Low Risk</span>
          </div>
          <div className="rounded-lg border border-[#FEDF89] bg-[#FFFAEB] py-1.5 px-2">
            <span className="block font-mono font-bold text-[#B45309]">30–59</span>
            <span className="text-[#475569]">Medium Risk</span>
          </div>
          <div className="rounded-lg border border-[#FECDCA] bg-[#FEF3F2] py-1.5 px-2">
            <span className="block font-mono font-bold text-[#E5484D]">60–100</span>
            <span className="text-[#475569]">High Risk</span>
          </div>
        </div>
      </div>

      <p
        className={`rounded-xl border p-3.5 text-xs leading-relaxed ${meta.badgeClass}`}
      >
        {meta.summary}
      </p>
    </div>
  );
}
