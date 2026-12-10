import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { RISK_COLORS } from '@/domain/opportunity';

export function BreakdownBarChart({ breakdown = [] }) {
  const getBarColor = (score, max) => {
    const ratio = max > 0 ? score / max : 0;
    if (ratio >= 0.6) return RISK_COLORS.HIGH;
    if (ratio >= 0.3) return RISK_COLORS.MEDIUM;
    if (score > 0) return RISK_COLORS.LOW;
    return 'var(--chart-track)';
  };

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={breakdown} layout="vertical" margin={{ top: 4, right: 20, left: 16, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" horizontal={false} />
          <XAxis
            type="number"
            domain={[0, 30]}
            stroke="var(--text-secondary)"
            fontSize={11}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            type="category"
            dataKey="category"
            stroke="var(--text-primary)"
            fontSize={12}
            tickLine={false}
            axisLine={false}
            width={108}
          />
          <Tooltip
            cursor={{ fill: 'var(--brand-primary-soft)' }}
            formatter={(val, _name, props) => [`${val} / ${props.payload.max} pts`, 'Risk Contribution']}
            contentStyle={{
              backgroundColor: 'var(--card)',
              borderColor: 'var(--border-strong)',
              borderRadius: '8px',
              fontSize: '12px',
              color: 'var(--foreground)',
            }}
            itemStyle={{ color: 'var(--foreground)' }}
          />
          <Bar dataKey="score" radius={[0, 4, 4, 0]} maxBarSize={18}>
            {breakdown.map((entry, idx) => (
              <Cell key={idx} fill={getBarColor(entry.score, entry.max)} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
