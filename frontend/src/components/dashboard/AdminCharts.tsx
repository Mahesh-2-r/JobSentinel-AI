import { useMemo } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { UserGrowthPoint } from '@/services/admin.service';
import type { ScamReport } from '@/types/report.types';

export function ScamReportTrendsChart({ reports }: { reports: ScamReport[] }) {
  const data = useMemo(() => {
    let pending = 0;
    let underReview = 0;
    let resolved = 0;
    for (const r of reports) {
      if (r.status === 'Resolved') resolved += 1;
      else if (r.status === 'Under Review') underReview += 1;
      else pending += 1;
    }
    return [
      { status: 'Pending', count: pending, color: 'var(--chart-gray)' },
      { status: 'Under Review', count: underReview, color: 'var(--chart-navy)' },
      { status: 'Resolved', count: resolved, color: 'var(--chart-emerald)' },
    ];
  }, [reports]);

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 12, left: -18, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" vertical={false} />
          <XAxis
            dataKey="status"
            stroke="var(--text-muted)"
            fontSize={11}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            stroke="var(--text-muted)"
            fontSize={11}
            tickLine={false}
            axisLine={false}
            allowDecimals={false}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: 'var(--surface-card)',
              borderColor: 'var(--border-subtle)',
              borderRadius: '10px',
              fontSize: '12px',
              color: 'var(--text-primary)',
            }}
          />
          <Bar
            dataKey="count"
            name="Reports"
            radius={[6, 6, 0, 0]}
            maxBarSize={44}
            animationBegin={0}
            animationDuration={460}
          >
            {data.map((entry) => (
              <Cell key={entry.status} fill={entry.color} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function UserGrowthChart({ data }: { data: UserGrowthPoint[] }) {
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" vertical={false} />
          <XAxis
            dataKey="month"
            stroke="var(--text-muted)"
            fontSize={11}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            stroke="var(--text-muted)"
            fontSize={11}
            tickLine={false}
            axisLine={false}
            allowDecimals={false}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: 'var(--surface-card)',
              borderColor: 'var(--border-subtle)',
              borderRadius: '10px',
              fontSize: '12px',
              color: 'var(--text-primary)',
            }}
          />
          <Legend wrapperStyle={{ fontSize: '11px', color: 'var(--text-secondary)' }} />
          <Area
            type="monotone"
            dataKey="jobSeekers"
            name="Mock Job Seeker Accounts"
            stroke="var(--chart-emerald)"
            fill="var(--chart-emerald)"
            fillOpacity={0.18}
            strokeWidth={2}
            animationBegin={0}
            animationDuration={460}
          />
          <Area
            type="monotone"
            dataKey="scans"
            name="Mock Monthly Scans"
            stroke="var(--chart-navy)"
            fill="var(--chart-navy)"
            fillOpacity={0.1}
            strokeWidth={2}
            animationBegin={0}
            animationDuration={460}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
