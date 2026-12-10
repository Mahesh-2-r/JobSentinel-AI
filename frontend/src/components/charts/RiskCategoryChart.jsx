import React, { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

export function RiskCategoryChart({ analyses = [] }) {
  const data = useMemo(() => {
    const categoryTotals = {};

    analyses.forEach((a) => {
      (a.indicators || []).forEach((ind) => {
        const rawTitle = ind.title || 'Signal';
        const shortName = rawTitle
          .replace(' Indicators', '')
          .replace(' Requests', '')
          .replace(' Requirements', '')
          .replace(' Patterns', '');
        if (!categoryTotals[rawTitle]) {
          categoryTotals[rawTitle] = { name: shortName, triggered: 0 };
        }
        if (ind.severity !== 'None') {
          categoryTotals[rawTitle].triggered += 1;
        }
      });
    });

    return Object.values(categoryTotals);
  }, [analyses]);

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 12, left: -20, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
          <XAxis
            dataKey="name"
            stroke="var(--text-secondary)"
            fontSize={10}
            tickLine={false}
            axisLine={false}
            interval={0}
            angle={-15}
            textAnchor="end"
            height={48}
          />
          <YAxis
            stroke="var(--text-secondary)"
            fontSize={11}
            tickLine={false}
            axisLine={false}
            allowDecimals={false}
          />
          <Tooltip
            cursor={{ fill: 'var(--brand-primary-soft)' }}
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
            verticalAlign="top"
            height={26}
            wrapperStyle={{ fontSize: '11px', color: 'var(--text-secondary)' }}
          />
          <Bar
            dataKey="triggered"
            name="Flagged Indicators"
            fill="var(--brand-primary)"
            radius={[4, 4, 0, 0]}
            maxBarSize={32}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
