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
      bg: 'bg-[#EEF3FF]',
      fg: 'text-[#315EF5]',
    },
    {
      label: 'Total Jobs Analysed',
      value: metrics.totalJobsAnalysed,
      sub: metrics.dataSource === 'fastapi' ? 'Synced from FastAPI' : 'Workspace demonstration records',
      icon: Layers,
      bg: 'bg-[#ECFDF3]',
      fg: 'text-[#16A36A]',
    },
    {
      label: 'Scam Reports',
      value: metrics.totalScamReports,
      sub: 'User-submitted fraud alerts',
      icon: Flag,
      bg: 'bg-[#FFFAEB]',
      fg: 'text-[#B45309]',
    },
    {
      label: 'High Risk Jobs Detected',
      value: metrics.highRiskDetected,
      sub: 'Postings classified High Risk',
      icon: ShieldAlert,
      bg: 'bg-[#FEF3F2]',
      fg: 'text-[#E5484D]',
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
        <div className="flex flex-col gap-4 border-b border-[#E2E8F0] pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1">
            <Badge variant="neutral" className="font-mono text-[11px]">
              {metrics.dataSource === 'fastapi'
                ? 'FastAPI Metrics + Mock User Demo'
                : 'Mock Demonstration Data'}
            </Badge>
            <h2 className="text-xl font-extrabold text-[#101B36] sm:text-2xl">
              Security &amp; Moderation Command Overview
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
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {kpiCards.map((item, idx) => {
            const Icon = item.icon;
            return (
              <motion.div
                key={item.label}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: idx * 0.04 }}
              >
                <Card className="p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#64748B]">{item.label}</span>
                    <div
                      className={`flex h-9 w-9 items-center justify-center rounded-lg ${item.bg} ${item.fg}`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                  </div>
                  <p className="font-display text-3xl font-extrabold text-[#101B36]">
                    {item.value}
                  </p>
                  <p className="text-xs text-[#64748B]">{item.sub}</p>
                </Card>
              </motion.div>
            );
          })}
        </div>

        {/* Row 1 Charts: Job Scan Activity + Low/Medium/High Risk Distribution */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-8 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-[#101B36]">Job Scan Activity</h3>
                <p className="text-xs text-[#64748B]">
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
              <h3 className="text-base font-bold text-[#101B36]">Risk Tier Distribution</h3>
              <p className="text-xs text-[#64748B]">Low / Medium / High Risk split</p>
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
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-[#101B36]">Scam Report Status Breakdown</h3>
                <p className="text-xs text-[#64748B]">
                  Pending, Under Review, and Resolved user reports
                </p>
              </div>
              <Link
                to="/admin/scam-reports"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#315EF5] hover:underline"
              >
                Manage <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <ScamReportTrendsChart reports={reports} />
          </Card>

          <Card className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-[#101B36]">User &amp; Scan Growth</h3>
                <p className="text-xs text-[#64748B]">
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
          <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
            <div>
              <h3 className="text-base font-bold text-[#101B36]">Latest Scam Reports Queue</h3>
              <p className="text-xs text-[#64748B]">
                Open Scam Reports to inspect details and update review status
              </p>
            </div>
            <Link
              to="/admin/scam-reports"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#315EF5] hover:underline"
            >
              View All Reports <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {recentReports.length === 0 ? (
            <p className="py-6 text-center text-xs text-[#64748B]">
              No scam reports currently in queue.
            </p>
          ) : (
            <div className="divide-y divide-[#E2E8F0]">
              {recentReports.map((rep) => (
                <div
                  key={rep.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-1 last:pb-1"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#101B36]">{rep.jobTitle}</p>
                    <p className="truncate text-xs text-[#64748B]">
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
                          ? 'primary'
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
