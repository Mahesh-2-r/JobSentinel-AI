import React from 'react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

export function WeeklyActivityChart({ data }) {
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 10, right: 12, left: -20, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
          <XAxis
            dataKey="day"
            stroke="var(--text-secondary)"
            fontSize={11}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            stroke="var(--text-secondary)"
            fontSize={11}
            tickLine={false}
            axisLine={false}
            allowDecimals={false}
          />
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
          <Legend
            verticalAlign="bottom"
            height={28}
            wrapperStyle={{ fontSize: '11px', color: 'var(--text-secondary)' }}
          />
          <Line
            type="monotone"
            dataKey="analyses"
            name="Opportunities Scanned"
            stroke="var(--brand-primary)"
            strokeWidth={2.5}
            dot={{ r: 3.5, fill: 'var(--brand-primary)', strokeWidth: 0 }}
            activeDot={{ r: 5.5, fill: 'var(--brand-secondary)' }}
          />
          <Line
            type="monotone"
            dataKey="flagged"
            name="Flagged (Med/High)"
            stroke="var(--risk-high)"
            strokeWidth={2}
            strokeDasharray="4 4"
            dot={{ r: 3, fill: 'var(--risk-high)', strokeWidth: 0 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
