import React from 'react';
import { TrendingDown, TrendingUp } from 'lucide-react';
import { AnimatedCounter } from '@/components/motion/MotionPrimitives';

export function StatCard({
  title,
  value,
  subtitle,
  trend,
  trendUp = true,
  icon: Icon,
  tone = 'mint',
  active = false,
  onClick,
}) {
  const iconColors = {
    mint: 'text-[var(--brand-primary)]',
    rose: 'text-[var(--brand-rose)]',
    blue: 'text-[var(--brand-secondary)]',
    red: 'text-[var(--risk-high)]',
    amber: 'text-[var(--risk-medium)]',
    emerald: 'text-[var(--risk-low)]',
  };

  const activeAccent = {
    mint: 'border-[var(--brand-primary)]/60 bg-[var(--brand-primary-soft)]',
    rose: 'border-[var(--brand-primary)]/60 bg-[var(--brand-primary-soft)]',
    blue: 'border-[var(--brand-secondary)]/60 bg-[var(--brand-secondary-soft)]',
    red: 'border-[var(--risk-high-border)] bg-[var(--risk-high-bg)]',
    amber: 'border-[var(--risk-medium-border)] bg-[var(--risk-medium-bg)]',
    emerald: 'border-[var(--risk-low-border)] bg-[var(--risk-low-bg)]',
  };

  const isNumeric = typeof value === 'number' && Number.isFinite(value);

  return (
    <div
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onClick={onClick}
      onKeyDown={(e) => {
        if (onClick && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onClick();
        }
      }}
      className={`group rounded-lg border p-5 interactive-card ${
        active
          ? activeAccent[tone] || activeAccent.mint
          : 'border-border bg-card hover:border-[var(--brand-primary)]/45'
      } ${onClick ? 'cursor-pointer focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary)]/40' : ''}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">{title}</p>
          <p className="text-3xl font-display font-bold text-foreground mt-2 tracking-tight tabular-nums">
            {isNumeric ? <AnimatedCounter value={value} /> : value}
          </p>
        </div>
        {Icon && (
          <Icon
            className={`w-4 h-4 shrink-0 mt-0.5 transition-transform duration-200 group-hover:scale-110 ${
              iconColors[tone] || iconColors.mint
            }`}
          />
        )}
      </div>

      <div className="flex items-center justify-between gap-2 mt-4 pt-3 border-t border-border">
        {subtitle && <p className="text-[11px] text-muted-foreground truncate">{subtitle}</p>}
        {trend && (
          <span
            className={`inline-flex items-center gap-1 text-[11px] font-mono shrink-0 ${
              trendUp ? 'text-[var(--risk-low)]' : 'text-[var(--risk-medium)]'
            }`}
          >
            {trendUp ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
            {trend}
          </span>
        )}
      </div>
    </div>
  );
}
