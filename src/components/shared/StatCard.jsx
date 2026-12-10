import React from 'react';
import { TrendingDown, TrendingUp } from 'lucide-react';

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
    mint: 'text-[#2EF2B8]',
    rose: 'text-[#2EF2B8]',
    blue: 'text-[#C8FF3D]',
    red: 'text-[#FF4D6A]',
    amber: 'text-[#F5A623]',
    emerald: 'text-[#2EF2B8]',
  };

  const activeAccent = {
    mint: 'border-[#2EF2B8]/70 bg-[#121D21]',
    rose: 'border-[#2EF2B8]/70 bg-[#121D21]',
    blue: 'border-[#C8FF3D]/70 bg-[#151D17]',
    red: 'border-[#FF4D6A]/70 bg-[#1C1216]',
    amber: 'border-[#F5A623]/70 bg-[#1D1811]',
    emerald: 'border-[#2EF2B8]/70 bg-[#121D21]',
  };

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
      className={`rounded-lg border p-5 transition-colors ${
        active
          ? activeAccent[tone] || activeAccent.mint
          : 'border-[#8F9FA6]/16 bg-[#0E1318] hover:border-[#2EF2B8]/40'
      } ${onClick ? 'cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#2EF2B8]/40' : ''}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-mono uppercase tracking-wider text-[#8F9FA6]">{title}</p>
          <p className="text-3xl font-display font-bold text-[#F2F6F5] mt-2 tracking-tight tabular-nums">
            {value}
          </p>
        </div>
        {Icon && <Icon className={`w-4 h-4 shrink-0 mt-0.5 ${iconColors[tone] || iconColors.mint}`} />}
      </div>

      <div className="flex items-center justify-between gap-2 mt-4 pt-3 border-t border-[#8F9FA6]/12">
        {subtitle && <p className="text-[11px] text-[#8F9FA6]/85 truncate">{subtitle}</p>}
        {trend && (
          <span
            className={`inline-flex items-center gap-1 text-[11px] font-mono shrink-0 ${
              trendUp ? 'text-[#2EF2B8]' : 'text-[#F5A623]'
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
