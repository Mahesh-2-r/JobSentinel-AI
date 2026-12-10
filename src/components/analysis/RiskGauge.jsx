import React from 'react';
import { Gauge } from '@/components/ui/gauge';
import { getRiskMeta, RISK_COLORS } from '../../models/opportunity';

export function RiskGauge({ score = 0, size = 215 }) {
  const clamped = Math.max(0, Math.min(100, score));
  const meta = getRiskMeta(clamped);

  return (
    <div className="flex flex-col items-center">
      <div className="relative flex flex-col items-center justify-center">
        <Gauge
          value={clamped}
          size={size}
          strokeWidth={10}
          gapPercent={4}
          showValue
          unit="/100"
          tickMarks
          primary={{
            0: RISK_COLORS.LOW,
            31: RISK_COLORS.MEDIUM,
            61: RISK_COLORS.HIGH,
          }}
          secondary="rgba(143, 159, 166, 0.2)"
          className={{
            textClassName: 'text-[#F2F6F5] font-display font-bold',
            labelClassName: 'text-[#8F9FA6]',
          }}
        />
        <span
          className={`mt-2 px-3 py-1 rounded-md font-mono text-xs font-semibold uppercase tracking-wider border ${meta.bgClass} ${meta.textClass} ${meta.borderClass}`}
        >
          {meta.level}
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2 w-full max-w-[276px] mt-4 text-center text-[11px]">
        <div className="rounded-md py-1.5 px-2 bg-[#2EF2B8]/10 border border-[#2EF2B8]/30">
          <span className="block font-mono font-semibold text-[#2EF2B8]">0–30</span>
          <span className="text-[#8F9FA6]">LOW RISK</span>
        </div>
        <div className="rounded-md py-1.5 px-2 bg-[#F5A623]/10 border border-[#F5A623]/30">
          <span className="block font-mono font-semibold text-[#F5A623]">31–60</span>
          <span className="text-[#8F9FA6]">MEDIUM</span>
        </div>
        <div className="rounded-md py-1.5 px-2 bg-[#FF4D6A]/10 border border-[#FF4D6A]/30">
          <span className="block font-mono font-semibold text-[#FF4D6A]">61–100</span>
          <span className="text-[#8F9FA6]">HIGH RISK</span>
        </div>
      </div>

      <p className="text-[11px] text-[#8F9FA6] text-center mt-3">
        Risk indicator — not definitive proof of fraud or legitimacy.
      </p>
    </div>
  );
}
