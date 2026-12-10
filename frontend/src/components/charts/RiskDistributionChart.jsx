import React, { useMemo } from 'react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { RISK_COLORS } from '@/domain/opportunity';

const COLORS = [
  { name: 'Low Risk', color: RISK_COLORS.LOW },
  { name: 'Medium Risk', color: RISK_COLORS.MEDIUM },
  { name: 'High Risk', color: RISK_COLORS.HIGH },
];

export function RiskDistributionChart({ stats }) {
  const data = useMemo(
    () => [
      { name: 'Low Risk', value: stats.low, color: RISK_COLORS.LOW },
      { name: 'Medium Risk', value: stats.medium, color: RISK_COLORS.MEDIUM },
      { name: 'High Risk', value: stats.high, color: RISK_COLORS.HIGH },
    ],
    [stats.high, stats.low, stats.medium]
  );

  const hasData = stats.total > 0;

  return (
    <div className="flex flex-col h-full">
      <div className="h-56 w-full relative">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={hasData ? data : [{ name: 'No Data', value: 1, color: 'var(--chart-track)' }]}
              cx="50%"
              cy="50%"
              innerRadius={58}
              outerRadius={82}
              paddingAngle={hasData ? 4 : 0}
              dataKey="value"
              stroke="none"
            >
              {(hasData ? data : [{ color: 'var(--chart-track)' }]).map((entry, idx) => (
                <Cell key={`cell-${idx}`} fill={entry.color} />
              ))}
            </Pie>
            {hasData && (
              <Tooltip
                contentStyle={{
                  backgroundColor: 'var(--card)',
                  borderColor: 'var(--border-strong)',
                  borderRadius: '8px',
                  fontSize: '12px',
                  color: 'var(--foreground)',
                }}
                itemStyle={{ color: 'var(--foreground)' }}
              />
            )}
          </PieChart>
        </ResponsiveContainer>
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          <span className="text-2xl font-display font-bold text-foreground">{stats.total}</span>
          <span className="text-[11px] text-muted-foreground">Analysed</span>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 pt-3 border-t border-border">
        {COLORS.map((item) => {
          const val =
            item.name === 'Low Risk'
              ? stats.low
              : item.name === 'Medium Risk'
              ? stats.medium
              : stats.high;
          return (
            <div key={item.name} className="text-center">
              <div className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: item.color }} />
                {item.name.replace(' Risk', '')}
              </div>
              <p className="text-sm font-semibold text-foreground mt-0.5 font-mono">{val}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
