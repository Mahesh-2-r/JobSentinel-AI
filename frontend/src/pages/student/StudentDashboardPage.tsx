import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Flag,
  Layers,
  ScanSearch,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { motion } from 'motion/react';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { RiskBadge } from '@/components/common/RiskBadge';
import {
  RiskDistributionPie,
  ScanActivityChart,
} from '@/components/dashboard/ActivityCharts';
import { useAnalysisContext } from '@/context/AnalysisContext';
import { getJobSeekerSafetyTips } from '@/services/history.service';

function formatShortDate(iso: string): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;
  return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function StudentDashboardPage() {
  const { scans, stats, reports } = useAnalysisContext();
  const safetyTips = useMemo(() => getJobSeekerSafetyTips(), []);
  const recentScans = useMemo(() => scans.slice(0, 5), [scans]);

  const statCards = [
    {
      label: 'Total Jobs Scanned',
      value: stats.total,
      note: 'All evaluations in workspace',
      icon: Layers,
      accentBg: 'bg-[#EEF3FF]',
      accentText: 'text-[#315EF5]',
    },
    {
      label: 'Low Risk Jobs',
      value: stats.low,
      note: 'Few or no fraud patterns',
      icon: ShieldCheck,
      accentBg: 'bg-[#ECFDF3]',
      accentText: 'text-[#16A36A]',
    },
    {
      label: 'Medium Risk Jobs',
      value: stats.medium,
      note: 'Unverified details present',
      icon: AlertTriangle,
      accentBg: 'bg-[#FFFAEB]',
      accentText: 'text-[#B45309]',
    },
    {
      label: 'High Risk Jobs',
      value: stats.high,
      note: 'Strong fraud patterns matched',
      icon: ShieldAlert,
      accentBg: 'bg-[#FEF3F2]',
      accentText: 'text-[#E5484D]',
    },
  ];

  return (
    <DashboardLayout
      title="Job Seeker Dashboard"
      subtitle="Monitor your recent job scans, risk distribution, and recruitment safety tips"
    >
      <div className="space-y-8">
        {/* Top Action Strip */}
        <div className="flex flex-col gap-4 border-b border-[#E2E8F0] pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1">
            <Badge variant="neutral" className="font-mono text-[11px]">
              Mock Demonstration Workspace
            </Badge>
            <h2 className="text-xl font-extrabold text-[#111827] sm:text-2xl">
              Review Opportunity Risk Trends
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button asChild variant="primary">
              <Link to="/job-seeker/scan">
                <ScanSearch className="w-4 h-4" />
                Quick Scan
              </Link>
            </Button>
            <Button asChild variant="secondary">
              <Link to="/job-seeker/report-scam">
                <Flag className="w-4 h-4 text-[#E5484D]" />
                Report a Scam ({reports.length})
              </Link>
            </Button>
          </div>
        </div>

        {/* 4 Overview KPI Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {statCards.map((item, idx) => {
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
                      className={`flex h-9 w-9 items-center justify-center rounded-lg ${item.accentBg} ${item.accentText}`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                  </div>
                  <p className="font-display text-3xl font-extrabold text-[#101B36]">
                    {item.value}
                  </p>
                  <p className="text-xs text-[#64748B]">{item.note}</p>
                </Card>
              </motion.div>
            );
          })}
        </div>

        {/* Charts Grid */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-8 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-[#101B36]">7-Day Scan Activity</h3>
                <p className="text-xs text-[#64748B]">
                  Daily opportunities scanned vs. Medium/High Risk flags
                </p>
              </div>
              <Badge variant="neutral" className="font-mono text-[10px]">
                Demo Metrics
              </Badge>
            </div>
            <ScanActivityChart scans={scans} />
          </Card>

          <Card className="lg:col-span-4 p-6 space-y-4">
            <div>
              <h3 className="text-base font-bold text-[#101B36]">Risk Distribution</h3>
              <p className="text-xs text-[#64748B]">Low / Medium / High Risk split</p>
            </div>
            <RiskDistributionPie low={stats.low} medium={stats.medium} high={stats.high} />
          </Card>
        </div>

        {/* Recent Scans + Safety Tips */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-7 p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
              <div>
                <h3 className="text-base font-bold text-[#101B36]">Recent Scans</h3>
                <p className="text-xs text-[#64748B]">Click any entry to inspect its full report</p>
              </div>
              <Link
                to="/job-seeker/history"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:underline"
              >
                View All <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {recentScans.length === 0 ? (
              <div className="py-8 text-center space-y-3">
                <p className="text-sm font-medium text-[#475569]">No job scans recorded yet.</p>
                <Button asChild variant="primary" size="sm">
                  <Link to="/job-seeker/scan">Scan Your First Job</Link>
                </Button>
              </div>
            ) : (
              <div className="divide-y divide-[#E2E8F0]">
                {recentScans.map((scan) => (
                  <div
                    key={scan.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3.5 first:pt-1 last:pb-1"
                  >
                    <div className="min-w-0">
                      <Link
                        to={`/job-seeker/analysis/${scan.id}`}
                        className="block truncate text-sm font-semibold text-[#111827] hover:text-[#2563EB]"
                      >
                        {scan.input.jobTitle}
                      </Link>
                      <p className="truncate text-xs text-[#64748B]">
                        {scan.input.companyName} · {formatShortDate(scan.analyzedAt)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2.5 shrink-0">
                      <RiskBadge level={scan.riskLevel} score={scan.riskScore} />
                      <Button asChild variant="ghost" size="sm">
                        <Link to={`/job-seeker/analysis/${scan.id}`}>View</Link>
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card className="lg:col-span-5 p-6 space-y-4">
            <div className="border-b border-[#E2E8F0] pb-3">
              <h3 className="text-base font-bold text-[#101B36]">Safety Tips</h3>
              <p className="text-xs text-[#64748B]">
                Essential checks before responding to recruiters
              </p>
            </div>
            <div className="space-y-3">
              {safetyTips.map((tip) => (
                <div
                  key={tip.title}
                  className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 space-y-1"
                >
                  <p className="text-xs font-bold text-[#101B36]">{tip.title}</p>
                  <p className="text-xs leading-relaxed text-[#475569]">{tip.detail}</p>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}
