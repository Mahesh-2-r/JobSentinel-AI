import React from 'react';
import { Gauge } from '@/components/ui/gauge';
import { getRiskMeta, RISK_COLORS } from '@/domain/opportunity';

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
          secondary="var(--chart-track)"
          className={{
            textClassName: 'text-foreground font-display font-bold',
            labelClassName: 'text-muted-foreground',
          }}
        />
        <span
          className={`mt-2 px-3 py-1 rounded-md font-mono text-xs font-semibold uppercase tracking-wider border ${meta.bgClass} ${meta.textClass} ${meta.borderClass}`}
        >
          {meta.level}
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2 w-full max-w-[276px] mt-4 text-center text-[11px]">
        <div className="rounded-md py-1.5 px-2 bg-[var(--risk-low-bg)] border border-[var(--risk-low-border)]">
          <span className="block font-mono font-semibold text-[var(--risk-low)]">0–30</span>
          <span className="text-muted-foreground">LOW RISK</span>
        </div>
        <div className="rounded-md py-1.5 px-2 bg-[var(--risk-medium-bg)] border border-[var(--risk-medium-border)]">
          <span className="block font-mono font-semibold text-[var(--risk-medium)]">31–60</span>
          <span className="text-muted-foreground">MEDIUM</span>
        </div>
        <div className="rounded-md py-1.5 px-2 bg-[var(--risk-high-bg)] border border-[var(--risk-high-border)]">
          <span className="block font-mono font-semibold text-[var(--risk-high)]">61–100</span>
          <span className="text-muted-foreground">HIGH RISK</span>
        </div>
      </div>

      <p className="text-[11px] text-muted-foreground text-center mt-3">
        Risk indicator — not definitive proof of fraud or legitimacy.
      </p>
    </div>
  );
}
