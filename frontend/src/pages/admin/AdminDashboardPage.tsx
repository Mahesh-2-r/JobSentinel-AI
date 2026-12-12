import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowUpRight,
  BellRing,
  Flag,
  FolderKanban,
  HeartPulse,
  Layers,
  ShieldAlert,
  ShieldCheck,
  Users,
} from 'lucide-react';
import {
  Area,
  AreaChart,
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
import { Button } from '@/components/ui/button';
import {
  CommandSectionHeader,
  DataOriginBadge,
  IntelStatCard,
  SeverityBadge,
} from '@/components/admin/AdminCommandPrimitives';
import { fetchIntelOverview } from '@/services/adminIntel.service';

interface OverviewPayload {
  kpis: {
    total_users: number;
    total_scans: number;
    suspicious_detected: number;
    genuine_identified: number;
    pending_investigations: number;
    community_reports: number;
    critical_alerts: number;
    system_health: string;
  };
  data_attribution: {
    live_scans: number;
    live_reports: number;
    demo_seed_cases: number;
    note: string;
  };
  threat_activity_series: Array<{
    day: string;
    suspicious: number;
    genuine: number;
    reports: number;
  }>;
  category_distribution: Array<{ category: string; count: number }>;
  top_red_flags: Array<{ flag: string; count: number }>;
  recent_investigations: Array<{
    case_id: string;
    job_title: string;
    company_name: string;
    severity: string;
    status: string;
    risk_score: number;
    data_origin: 'live' | 'demo_seed';
  }>;
  latest_reports: Array<{
    report_id: string;
    job_title: string;
    company_name?: string;
    report_reason: string;
    status: string;
    created_at: string;
  }>;
  high_priority_alerts: Array<{
    alert_id: string;
    title: string;
    severity: string;
    summary: string;
    data_origin: 'live' | 'demo_seed';
  }>;
  recent_activity: Array<{
    log_id: string;
    actor_name: string;
    action: string;
    target_id: string;
    timestamp: string;
  }>;
  runtime_health: {
    avg_response_ms: number;
    error_rate_pct: number;
    total_requests: number;
  };
}

export function AdminDashboardPage() {
  const [days, setDays] = useState<number>(30);
  const [category, setCategory] = useState<string>('all');
  const [data, setData] = useState<OverviewPayload | null>(null);
  const [loading, setLoading] = useState(true);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    try {
      const res = (await fetchIntelOverview({
        days,
        category: category === 'all' ? undefined : category,
      })) as OverviewPayload;
      setData(res);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to load command center overview.');
    } finally {
      setLoading(false);
    }
  }, [days, category]);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  const k = data?.kpis;

  return (
    <DashboardLayout
      role="admin"
      title="Global Threat Command Center"
      subtitle="Unified recruitment fraud intelligence across DETECT, INVESTIGATE, and PROTECT operations"
    >
      <div className="space-y-6">
        <CommandSectionHeader
          eyebrow="DETECT · INVESTIGATE · PROTECT"
          title="Command Overview"
          description="Live platform scan telemetry paired with clearly attributed investigation clusters and active protection alerts."
          onRefresh={() => void loadOverview()}
          loading={loading}
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Date window filter"
                value={days}
                onChange={(e) => setDays(Number(e.target.value))}
                className="h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] px-3 text-xs text-[var(--text-primary)]"
              >
                <option value={7}>Last 7 Days</option>
                <option value={30}>Last 30 Days</option>
                <option value={90}>Last 90 Days</option>
              </select>

              <select
                aria-label="Threat category filter"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] px-3 text-xs text-[var(--text-primary)]"
              >
                <option value="all">All Categories</option>
                <option value="financial">Financial / Fees</option>
                <option value="communication">Off-Platform Chat</option>
                <option value="identity">PII / Credentials</option>
                <option value="salary">Compensation</option>
              </select>

              <Button asChild variant="primary" size="sm">
                <Link to="/admin/black-box">
                  <span>Open The Black Box</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
            </div>
          }
        />

        {data?.data_attribution && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] px-4 py-2.5 text-xs">
            <span className="text-[var(--text-secondary)]">{data.data_attribution.note}</span>
            <div className="flex items-center gap-2 font-mono text-[11px]">
              <Badge variant="low">Live Scans: {data.data_attribution.live_scans}</Badge>
              <Badge variant="medium">Demo Seed Cases: {data.data_attribution.demo_seed_cases}</Badge>
            </div>
          </div>
        )}

        {/* 8 Core KPI Cards */}
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <IntelStatCard
            label="Total Users"
            value={k?.total_users ?? '—'}
            hint="Registered accounts"
            icon={Users}
          />
          <IntelStatCard
            label="Total Job Scans"
            value={k?.total_scans ?? '—'}
            hint="ML + heuristic evaluations"
            icon={Layers}
          />
          <IntelStatCard
            label="Suspicious Detected"
            value={k?.suspicious_detected ?? '—'}
            hint="Medium / High risk postings"
            icon={ShieldAlert}
            tone="crimson"
          />
          <IntelStatCard
            label="Legitimate Identified"
            value={k?.genuine_identified ?? '—'}
            hint="Low risk evaluations"
            icon={ShieldCheck}
            tone="emerald"
          />
          <IntelStatCard
            label="Pending Investigations"
            value={k?.pending_investigations ?? '—'}
            hint="Active open case files"
            icon={FolderKanban}
            tone="amber"
          />
          <IntelStatCard
            label="Community Reports"
            value={k?.community_reports ?? '—'}
            hint="Submitted user escalations"
            icon={Flag}
          />
          <IntelStatCard
            label="Critical Threat Alerts"
            value={k?.critical_alerts ?? '—'}
            hint="Advisories & critical incidents"
            icon={BellRing}
            tone="crimson"
          />
          <IntelStatCard
            label="System Health"
            value={k?.system_health ?? '—'}
            hint={
              data?.runtime_health
                ? `${data.runtime_health.avg_response_ms} ms avg · ${data.runtime_health.error_rate_pct}% err`
                : 'Probing telemetry'
            }
            icon={HeartPulse}
            tone={k?.system_health === 'Degraded' ? 'amber' : 'emerald'}
          />
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <Card className="lg:col-span-7 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-[var(--text-primary)]">
                  Threat Activity Over Time
                </h3>
                <p className="text-xs text-[var(--text-muted)]">
                  7-day volume across suspicious scans, legitimate evaluations, and reports
                </p>
              </div>
              <Badge variant="neutral" className="font-mono text-[10px]">7-Day Window</Badge>
            </div>
            <div className="h-[240px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={data?.threat_activity_series || []}
                  margin={{ top: 10, right: 12, left: -16, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
                  <XAxis dataKey="day" stroke="var(--text-muted)" fontSize={11} />
                  <YAxis allowDecimals={false} stroke="var(--text-muted)" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--surface-card)',
                      borderColor: 'var(--border-strong)',
                      borderRadius: 8,
                      color: 'var(--text-primary)',
                      fontSize: 12,
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="suspicious"
                    name="Suspicious"
                    stroke="var(--status-high)"
                    fill="var(--status-high-bg)"
                    strokeWidth={2}
                  />
                  <Area
                    type="monotone"
                    dataKey="genuine"
                    name="Legitimate"
                    stroke="var(--status-low)"
                    fill="var(--status-low-bg)"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card className="lg:col-span-5 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-[var(--text-primary)]">
                  Scam Category Distribution
                </h3>
                <p className="text-xs text-[var(--text-muted)]">
                  Triggered indicator families
                </p>
              </div>
              <Link
                to="/admin/threat-forecast"
                className="font-mono text-[11px] font-semibold text-[#FB7185] hover:underline"
              >
                Forecasting →
              </Link>
            </div>
            <div className="h-[240px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={data?.category_distribution || []}
                  layout="vertical"
                  margin={{ top: 4, right: 16, left: 8, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
                  <XAxis type="number" allowDecimals={false} stroke="var(--text-muted)" fontSize={11} />
                  <YAxis type="category" dataKey="category" width={120} stroke="var(--text-secondary)" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--surface-card)',
                      borderColor: 'var(--border-strong)',
                      borderRadius: 8,
                      color: 'var(--text-primary)',
                      fontSize: 12,
                    }}
                  />
                  <Bar dataKey="count" name="Signals" fill="var(--emerald)" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>

        {/* Operational Feeds Grid */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Recent Investigations */}
          <Card className="lg:col-span-6 p-5 space-y-3">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2.5">
              <h3 className="text-sm font-bold text-[var(--text-primary)]">
                Recent Investigations
              </h3>
              <Link
                to="/admin/cases"
                className="font-mono text-[11px] font-semibold text-[#FB7185] hover:underline"
              >
                All Cases →
              </Link>
            </div>
            <div className="space-y-2.5">
              {(data?.recent_investigations || []).map((c) => (
                <Link
                  key={c.case_id}
                  to={`/admin/black-box/${encodeURIComponent(c.case_id)}`}
                  className="flex items-center justify-between gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-bg)] p-3 hover:border-[var(--border-strong)] transition-colors"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11px] font-bold text-[#FB7185]">
                        {c.case_id}
                      </span>
                      <DataOriginBadge origin={c.data_origin} />
                    </div>
                    <p className="mt-1 truncate text-xs font-semibold text-[var(--text-primary)]">
                      {c.job_title}
                    </p>
                    <p className="truncate text-[11px] text-[var(--text-muted)]">
                      {c.company_name} · {c.status}
                    </p>
                  </div>
                  <SeverityBadge severity={c.severity} />
                </Link>
              ))}
            </div>
          </Card>

          {/* Top Red Flags & Alerts */}
          <Card className="lg:col-span-6 p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2.5">
              <h3 className="text-sm font-bold text-[var(--text-primary)]">
                Most Frequently Detected Red Flags
              </h3>
              <Link
                to="/admin/rules"
                className="font-mono text-[11px] font-semibold text-[#FB7185] hover:underline"
              >
                Rules Engine →
              </Link>
            </div>
            <div className="space-y-2">
              {(data?.top_red_flags || []).map((f) => (
                <div
                  key={f.flag}
                  className="flex items-center justify-between gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-bg)] px-3 py-2 text-xs"
                >
                  <span className="truncate text-[var(--text-secondary)]">{f.flag}</span>
                  <span className="font-mono font-bold text-[#FB7185] tabular-nums">
                    {f.count}
                  </span>
                </div>
              ))}
            </div>

            <div className="pt-2 border-t border-[var(--border-subtle)] space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  High-Priority Safety Advisories
                </h4>
                <Link
                  to="/admin/safety-alerts"
                  className="font-mono text-[11px] text-[#FB7185] hover:underline"
                >
                  Manage Alerts
                </Link>
              </div>
              {(data?.high_priority_alerts || []).slice(0, 2).map((a) => (
                <div
                  key={a.alert_id}
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-2.5 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[var(--text-primary)] truncate">
                      {a.title}
                    </span>
                    <SeverityBadge severity={a.severity} />
                  </div>
                </div>
              ))}
            </div>
          </Card>

          {/* Latest Submitted Reports & Admin Activity */}
          <Card className="lg:col-span-6 p-5 space-y-3">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2.5">
              <h3 className="text-sm font-bold text-[var(--text-primary)]">
                Latest Community Reports
              </h3>
              <Link
                to="/admin/scam-reports"
                className="font-mono text-[11px] font-semibold text-[#FB7185] hover:underline"
              >
                Moderation Queue →
              </Link>
            </div>
            {(data?.latest_reports || []).length === 0 ? (
              <p className="text-xs text-[var(--text-muted)] py-4 text-center">
                No user-submitted reports yet.
              </p>
            ) : (
              <div className="space-y-2">
                {data!.latest_reports.map((rep) => (
                  <div
                    key={rep.report_id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-bg)] px-3 py-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-[var(--text-primary)]">
                        {rep.job_title}
                      </p>
                      <p className="truncate text-[11px] text-[var(--text-muted)]">
                        {rep.company_name || 'Company unspecified'} · {rep.report_reason.replace(/_/g, ' ')}
                      </p>
                    </div>
                    <Badge variant="neutral" className="shrink-0 text-[10px]">
                      {rep.status}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card className="lg:col-span-6 p-5 space-y-3">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2.5">
              <h3 className="text-sm font-bold text-[var(--text-primary)]">
                Recent Administrative Audit Activity
              </h3>
              <Link
                to="/admin/audit-logs"
                className="font-mono text-[11px] font-semibold text-[#FB7185] hover:underline"
              >
                Audit Logs →
              </Link>
            </div>
            <div className="space-y-2">
              {(data?.recent_activity || []).map((log) => (
                <div
                  key={log.log_id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-bg)] px-3 py-2 text-xs"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <Activity className="h-3.5 w-3.5 shrink-0 text-[#FB7185]" />
                    <span className="truncate font-mono text-[11px] text-[var(--text-primary)]">
                      {log.action}
                    </span>
                    <span className="truncate text-[11px] text-[var(--text-muted)]">
                      ({log.target_id})
                    </span>
                  </div>
                  <span className="shrink-0 font-mono text-[10px] text-[var(--text-muted)]">
                    {log.actor_name}
                  </span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}
