import { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { AnalysisResult } from '@/types/analysis.types';

export function ScanActivityChart({ scans }: { scans: AnalysisResult[] }) {
  const data = useMemo(() => {
    const days: Array<{ key: string; day: string; total: number; flagged: number }> = [];
    const today = new Date();
    for (let offset = 6; offset >= 0; offset -= 1) {
      const d = new Date(today);
      d.setDate(today.getDate() - offset);
      days.push({
        key: d.toISOString().slice(0, 10),
        day: d.toLocaleDateString('en-US', { weekday: 'short' }),
        total: 0,
        flagged: 0,
      });
    }

    const byKey = new Map(days.map((d) => [d.key, d]));
    for (const scan of scans) {
      const key = (scan.analyzedAt || '').slice(0, 10);
      const bucket = byKey.get(key);
      if (bucket) {
        bucket.total += 1;
        if (scan.riskLevel === 'High' || scan.riskLevel === 'Medium') {
          bucket.flagged += 1;
        }
      }
    }
    return days;
  }, [scans]);

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" vertical={false} />
          <XAxis
            dataKey="day"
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
          <Bar
            dataKey="total"
            name="Total Scanned"
            fill="#315EF5"
            radius={[4, 4, 0, 0]}
            maxBarSize={24}
          />
          <Bar
            dataKey="flagged"
            name="Medium / High Risk"
            fill="#E5484D"
            radius={[4, 4, 0, 0]}
            maxBarSize={24}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function RiskDistributionPie({
  low,
  medium,
  high,
}: {
  low: number;
  medium: number;
  high: number;
}) {
  const total = low + medium + high;
  const chartData = useMemo(
    () => [
      { name: 'Low Risk', value: low, color: '#16A36A' },
      { name: 'Medium Risk', value: medium, color: '#F2A93B' },
      { name: 'High Risk', value: high, color: '#E5484D' },
    ],
    [low, medium, high]
  );

  return (
    <div className="flex flex-col justify-between h-full">
      <div className="relative h-52 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={total > 0 ? chartData : [{ name: 'No Data', value: 1, color: 'var(--border-subtle)' }]}
              cx="50%"
              cy="50%"
              innerRadius={56}
              outerRadius={80}
              paddingAngle={total > 0 ? 4 : 0}
              dataKey="value"
              stroke="none"
            >
              {(total > 0 ? chartData : [{ color: 'var(--border-subtle)' }]).map((entry, idx) => (
                <Cell key={idx} fill={entry.color} />
              ))}
            </Pie>
            {total > 0 && (
              <Tooltip
                contentStyle={{
                  backgroundColor: 'var(--surface-card)',
                  borderColor: 'var(--border-subtle)',
                  borderRadius: '10px',
                  fontSize: '12px',
                  color: 'var(--text-primary)',
                }}
              />
            )}
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-extrabold text-[#101B36]">{total}</span>
          <span className="text-[11px] text-[#64748B]">Scanned</span>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 border-t border-[#E2E8F0] pt-3 text-center">
        {chartData.map((item) => (
          <div key={item.name}>
            <span className="inline-flex items-center gap-1.5 text-[11px] text-[#64748B]">
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: item.color }} />
              {item.name.replace(' Risk', '')}
            </span>
            <p className="font-mono text-sm font-bold text-[#101B36] mt-0.5">{item.value}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
