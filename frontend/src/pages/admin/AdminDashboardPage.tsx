import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Flag,
  Layers,
  ShieldAlert,
  Users,
} from 'lucide-react';
import { motion } from 'motion/react';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  RiskDistributionPie,
  ScanActivityChart,
} from '@/components/dashboard/ActivityCharts';
import {
  ScamReportTrendsChart,
  UserGrowthChart,
} from '@/components/dashboard/AdminCharts';
import { CountUpNumber } from '@/components/motion/MotionPrimitives';
import { useAnalysisContext } from '@/context/AnalysisContext';
import {
  getAdminUserGrowthSeries,
  loadAdminOverviewMetrics,
  type AdminOverviewMetrics,
} from '@/services/admin.service';

export function AdminDashboardPage() {
  const { scans, reports, stats } = useAnalysisContext();
  const growthSeries = useMemo(() => getAdminUserGrowthSeries(), []);

  const [metrics, setMetrics] = useState<AdminOverviewMetrics>({
    totalUsers: 12,
    totalJobsAnalysed: stats.total,
    totalScamReports: reports.length,
    highRiskDetected: stats.high,
    lowRiskCount: stats.low,
    mediumRiskCount: stats.medium,
    highRiskCount: stats.high,
    dataSource: 'mock',
  });

  useEffect(() => {
    let active = true;
    loadAdminOverviewMetrics(scans, reports).then((resolved) => {
      if (active) setMetrics(resolved);
    });
    return () => {
      active = false;
    };
  }, [scans, reports]);

  const kpiCards = [
    {
      label: 'Total Users',
      value: metrics.totalUsers,
      sub: 'Mock demonstration accounts',
      icon: Users,
      bg: 'bg-[var(--navy)]/8 dark:bg-white/10',
      fg: 'text-[var(--navy)] dark:text-white',
    },
    {
      label: 'Total Jobs Analysed',
      value: metrics.totalJobsAnalysed,
      sub: metrics.dataSource === 'fastapi' ? 'Synced from FastAPI' : 'Workspace demonstration records',
      icon: Layers,
      bg: 'bg-[var(--status-low-bg)]',
      fg: 'text-[var(--status-low)]',
    },
    {
      label: 'Scam Reports',
      value: metrics.totalScamReports,
      sub: 'User-submitted fraud alerts',
      icon: Flag,
      bg: 'bg-[var(--status-medium-bg)]',
      fg: 'text-[#B45309] dark:text-[#FBBF24]',
    },
    {
      label: 'High Risk Jobs Detected',
      value: metrics.highRiskDetected,
      sub: 'Postings classified High Risk',
      icon: ShieldAlert,
      bg: 'bg-[var(--status-high-bg)]',
      fg: 'text-[#DC2626] dark:text-[#F87171]',
    },
  ];

  const recentReports = reports.slice(0, 4);

  return (
    <DashboardLayout
      role="admin"
      title="Admin Overview"
      subtitle="Platform monitoring, risk distribution, and scam report moderation summary"
    >
      <div className="space-y-8">
        {/* Top Admin Header */}
        <div className="flex flex-col gap-4 border-b border-[var(--border-subtle)] pb-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1.5">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--emerald)] dark:text-[#66D1B6]">
              {metrics.dataSource === 'fastapi' ? 'Platform Telemetry' : 'Workspace Telemetry'}
            </p>
            <h2 className="font-display text-2xl font-bold tracking-[-0.02em] text-[var(--text-primary)]">
              Security &amp; Moderation Overview
            </h2>
          </div>

          <Button asChild variant="primary">
            <Link to="/admin/scam-reports">
              <Flag className="w-4 h-4" />
              Moderate Scam Reports ({metrics.totalScamReports})
            </Link>
          </Button>
        </div>

        {/* 4 Admin KPI Cards */}
        <div className="grid grid-cols-1 gap-4 sm:gap-6 sm:grid-cols-2 xl:grid-cols-4">
          {kpiCards.map((item, idx) => {
            const Icon = item.icon;
            return (
              <motion.div
                key={item.label}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: idx * 0.04 }}
              >
                <Card interactive className="h-full p-6 flex flex-col justify-between gap-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-[var(--text-secondary)] truncate">{item.label}</span>
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${item.bg} ${item.fg}`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <p className="font-display text-[32px] font-bold leading-none tracking-[-0.02em] text-[var(--text-primary)] tabular-nums">
                      <CountUpNumber value={item.value} />
                    </p>
                    <p className="text-xs text-[var(--text-muted)] leading-snug">{item.sub}</p>
                  </div>
                </Card>
              </motion.div>
            );
          })}
        </div>

        {/* Row 1 Charts: Job Scan Activity + Low/Medium/High Risk Distribution */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-8 p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-[var(--text-primary)]">Job Scan Activity</h3>
                <p className="text-xs text-[var(--text-muted)]">
                  7-day volume of analysed postings vs. Medium/High Risk flags
                </p>
              </div>
              <Badge variant="neutral" className="font-mono text-[10px]">
                Demo Telemetry
              </Badge>
            </div>
            <ScanActivityChart scans={scans} />
          </Card>

          <Card className="lg:col-span-4 p-6 space-y-4">
            <div>
              <h3 className="text-base font-bold text-[var(--text-primary)]">Risk Tier Distribution</h3>
              <p className="text-xs text-[var(--text-muted)]">Low / Medium / High Risk split</p>
            </div>
            <RiskDistributionPie
              low={metrics.lowRiskCount}
              medium={metrics.mediumRiskCount}
              high={metrics.highRiskCount}
            />
          </Card>
        </div>

        {/* Row 2 Charts: Scam Report Trends + User Growth */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card className="p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-[var(--text-primary)]">Scam Report Status Breakdown</h3>
                <p className="text-xs text-[var(--text-muted)]">
                  Pending, Under Review, and Resolved user reports
                </p>
              </div>
              <Link
                to="/admin/scam-reports"
                className="link-underline inline-flex items-center gap-1 text-xs font-semibold text-[var(--emerald)] dark:text-[#66D1B6]"
              >
                Manage <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <ScamReportTrendsChart reports={reports} />
          </Card>

          <Card className="p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-[var(--text-primary)]">User &amp; Scan Growth</h3>
                <p className="text-xs text-[var(--text-muted)]">
                  Simulated 6-month growth trajectory (mock demonstration data)
                </p>
              </div>
              <Badge variant="neutral" className="font-mono text-[10px]">
                Mock Series
              </Badge>
            </div>
            <UserGrowthChart data={growthSeries} />
          </Card>
        </div>

        {/* Recent Scam Reports Queue */}
        <Card className="p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
            <div>
              <h3 className="text-base font-bold text-[var(--text-primary)]">Latest Scam Reports Queue</h3>
              <p className="text-xs text-[var(--text-muted)]">
                Open Scam Reports to inspect details and update review status
              </p>
            </div>
            <Link
              to="/admin/scam-reports"
              className="link-underline inline-flex items-center gap-1 text-xs font-semibold text-[var(--emerald)] dark:text-[#66D1B6]"
            >
              View All Reports <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {recentReports.length === 0 ? (
            <p className="py-6 text-center text-xs text-[var(--text-muted)]">
              No scam reports currently in queue.
            </p>
          ) : (
            <div className="divide-y divide-[var(--border-subtle)]">
              {recentReports.map((rep) => (
                <div
                  key={rep.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-1 last:pb-1 transition-colors hover:bg-[var(--surface-subtle)]/70 rounded-lg px-1.5 -mx-1.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[var(--text-primary)]">{rep.jobTitle}</p>
                    <p className="truncate text-xs text-[var(--text-muted)]">
                      {rep.companyName}
                      {rep.recruiterEmail ? ` · ${rep.recruiterEmail}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2.5 shrink-0">
                    <Badge
                      variant={
                        rep.status === 'Resolved'
                          ? 'low'
                          : rep.status === 'Under Review'
                          ? 'neutral'
                          : 'medium'
                      }
                    >
                      {rep.status}
                    </Badge>
                    <Button asChild variant="secondary" size="sm">
                      <Link to="/admin/scam-reports">Inspect</Link>
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </DashboardLayout>
  );
}
