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
import { RISK_COLORS } from '../../models/opportunity';

export function BreakdownBarChart({ breakdown = [] }) {
  const getBarColor = (score, max) => {
    const ratio = max > 0 ? score / max : 0;
    if (ratio >= 0.6) return RISK_COLORS.HIGH;
    if (ratio >= 0.3) return RISK_COLORS.MEDIUM;
    if (score > 0) return '#2EF2B8';
    return '#1A232C';
  };

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={breakdown} layout="vertical" margin={{ top: 4, right: 20, left: 16, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(143, 159, 166, 0.12)" horizontal={false} />
          <XAxis type="number" domain={[0, 30]} stroke="#8F9FA6" fontSize={11} tickLine={false} axisLine={false} />
          <YAxis
            type="category"
            dataKey="category"
            stroke="#F2F6F5"
            fontSize={12}
            tickLine={false}
            axisLine={false}
            width={108}
          />
          <Tooltip
            cursor={{ fill: 'rgba(46, 242, 184, 0.08)' }}
            formatter={(val, _name, props) => [`${val} / ${props.payload.max} pts`, 'Risk Contribution']}
            contentStyle={{
              backgroundColor: '#0E1318',
              borderColor: 'rgba(46, 242, 184, 0.25)',
              borderRadius: '8px',
              fontSize: '12px',
              color: '#F2F6F5',
            }}
          />
          <Bar dataKey="score" radius={[0, 4, 4, 0]} barSize={18}>
            {breakdown.map((entry, idx) => (
              <Cell key={`bar-${idx}`} fill={getBarColor(entry.score, entry.max)} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
