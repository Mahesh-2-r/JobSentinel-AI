import { useEffect, useState } from 'react';
import { Info, TrendingUp } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { toast } from 'sonner';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { CommandSectionHeader } from '@/components/admin/AdminCommandPrimitives';
import { fetchThreatForecastingApi } from '@/services/adminIntel.service';

export function AdminThreatForecastPage() {
  const [data, setData] = useState<{
    emerging_patterns: Array<{ pattern: string; occurrences: number }>;
    repeated_domains: Array<{ domain: string; occurrences: number }>;
    category_momentum: Array<{ category: string; count: number }>;
    forecast_caveat: string;
  } | null>(null);
  const [loading, setLoading] = useState(true);

  const loadForecast = async () => {
    setLoading(true);
    try {
      const res = await fetchThreatForecastingApi();
      setData(res);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to load Threat Forecasting.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadForecast();
  }, []);

  return (
    <DashboardLayout
      role="admin"
      title="Threat Forecasting"
      subtitle="Historical trend velocity across emerging scam categories, fee techniques, and repeated domains"
    >
      <div className="space-y-6">
        <CommandSectionHeader
          eyebrow="PATTERN MOMENTUM ANALYSIS"
          title="Observed Scam Technique Trends"
          description="Summarizes shifts across fake remote roles, registration fees, and repeated recruiter domains."
          onRefresh={() => void loadForecast()}
          loading={loading}
        />

        {data?.forecast_caveat && (
          <div className="flex items-start gap-2.5 rounded-lg border border-[#F59E0B]/35 bg-[#F59E0B]/10 px-4 py-3 text-xs text-[#FCD34D]">
            <Info className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{data.forecast_caveat}</span>
          </div>
        )}

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <Card className="lg:col-span-7 p-5 space-y-3">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-[#FB7185]" />
              <h3 className="text-sm font-bold text-[var(--text-primary)]">
                Top Emerging Recruitment Patterns
              </h3>
            </div>
            <div className="h-[260px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={data?.emerging_patterns || []}
                  layout="vertical"
                  margin={{ top: 6, right: 16, left: 10, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
                  <XAxis type="number" allowDecimals={false} stroke="var(--text-muted)" fontSize={11} />
                  <YAxis type="category" dataKey="pattern" width={140} stroke="var(--text-secondary)" fontSize={10} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--surface-card)',
                      borderColor: 'var(--border-strong)',
                      borderRadius: 8,
                      color: 'var(--text-primary)',
                      fontSize: 12,
                    }}
                  />
                  <Bar dataKey="occurrences" name="Observed Count" fill="var(--emerald)" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card className="lg:col-span-5 p-5 space-y-4">
            <h3 className="text-sm font-bold text-[var(--text-primary)]">
              Repeated Suspicious Domains
            </h3>
            <div className="space-y-2">
              {(data?.repeated_domains || []).map((d) => (
                <div
                  key={d.domain}
                  className="flex items-center justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-bg)] px-3 py-2 text-xs"
                >
                  <span className="font-mono text-[var(--text-primary)]">{d.domain}</span>
                  <Badge variant="high" className="font-mono">{d.occurrences} hits</Badge>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}
