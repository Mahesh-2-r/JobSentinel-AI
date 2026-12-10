import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  ClipboardList,
  Flag,
  GraduationCap,
  Layers,
  ShieldAlert,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { StatCard } from '@/components/common/StatCard';
import { RiskBadge } from '@/components/common/RiskBadge';
import { RiskDistributionChart } from '@/components/charts/RiskDistributionChart';
import { RiskCategoryChart } from '@/components/charts/RiskCategoryChart';
import { Reveal } from '@/components/motion/MotionPrimitives';
import { formatDisplayDate } from '@/lib/formatters';
import { useApp } from '@/app/providers/AppProvider';

export function AdminDashboardPage() {
  const { adminOverview } = useApp();

  if (!adminOverview) return null;

  const { metrics, analyses, reports, listings } = adminOverview;

  const platformChartStats = {
    total: metrics.totalJobsScanned,
    low: metrics.genuinePredictions,
    medium: metrics.mediumPredictions,
    high: metrics.fraudulentPredictions,
  };

  // Merge recent scans, scam reports, and recruiter listings for platform activity log
  const activityFeed = [
    ...analyses.slice(0, 4).map((a) => ({
      id: `scan-${a.id}`,
      type: 'Scan',
      title: a.input.jobTitle,
      actor: a.ownerEmail,
      detail: `${a.input.companyName} · ${a.riskLevel} (${a.riskScore}/100)`,
      timestamp: a.analyzedAt,
      badgeScore: a.riskScore,
      badgeLevel: a.riskLevel,
    })),
    ...reports.slice(0, 4).map((r) => ({
      id: `rep-${r.id}`,
      type: 'Scam Report',
      title: `${r.jobTitle} (${r.companyName})`,
      actor: r.ownerEmail || 'User',
      detail: `Status: ${r.status}`,
      timestamp: r.submittedAt,
    })),
    ...listings.slice(0, 4).map((l) => ({
      id: `lst-${l.id}`,
      type: 'Listing',
      title: `${l.jobTitle} (${l.companyName})`,
      actor: l.recruiterEmail,
      detail: `Listing Status: ${l.status}`,
      timestamp: l.updatedAt || l.createdAt,
    })),
  ]
    .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
    .slice(0, 8);

  return (
    <DashboardLayout
      title="Admin Dashboard"
      subtitle="Platform-wide oversight of users, fraud predictions, reported scams, and recruiter listings"
    >
      <div className="space-y-8">
        {/* Admin Management Quick Actions */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 pb-6 border-b border-border">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.16em] text-[var(--brand-secondary)]">
              <span>Administrator Console</span>
              <span className="text-[var(--text-subtle)]">·</span>
              <span className="text-[var(--brand-primary)]">Authorized Platform View</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-display font-bold text-foreground tracking-tight">
              Monitor accounts, scam reports, and job listing moderation
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Button
              asChild
              className="rounded-md bg-[var(--cta-bg)] hover:bg-[var(--cta-hover)] text-[var(--cta-text)] font-semibold"
            >
              <Link to="/admin/users">
                <Users className="w-4 h-4" />
                User Management
              </Link>
            </Button>
            <Button
              asChild
              variant="outline"
              className="rounded-md border-[var(--border-strong)] bg-card hover:bg-secondary text-foreground"
            >
              <Link to="/admin/reports">
                <Flag className="w-4 h-4 text-[var(--risk-high)]" />
                Scam Reports ({metrics.reportedScams})
              </Link>
            </Button>
            <Button
              asChild
              variant="outline"
              className="rounded-md border-[var(--border-strong)] bg-card hover:bg-secondary text-foreground"
            >
              <Link to="/admin/listings">
                <ClipboardList className="w-4 h-4 text-[var(--brand-primary)]" />
                Job Listings ({listings.length})
              </Link>
            </Button>
          </div>
        </div>

        {/* Account & Scan Overview KPIs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            title="Total Registered Users"
            value={metrics.totalUsers}
            subtitle="Students, recruiters & admins"
            trend={`${metrics.totalStudents} students · ${metrics.totalRecruiters} recruiters`}
            trendUp
            icon={Users}
            tone="mint"
          />
          <StatCard
            title="Total Students"
            value={metrics.totalStudents}
            subtitle="Registered student accounts"
            icon={GraduationCap}
            tone="blue"
          />
          <StatCard
            title="Total Recruiters"
            value={metrics.totalRecruiters}
            subtitle="Registered hiring accounts"
            icon={Building2}
            tone="mint"
          />
          <StatCard
            title="Total Jobs Scanned"
            value={metrics.totalJobsScanned}
            subtitle="Cumulative user scans"
            icon={Layers}
            tone="mint"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <StatCard
            title="Genuine Predictions (Low Risk)"
            value={metrics.genuinePredictions}
            subtitle="Scans scored 0–30"
            icon={ShieldCheck}
            tone="emerald"
          />
          <StatCard
            title="Fraudulent Predictions (High Risk)"
            value={metrics.fraudulentPredictions}
            subtitle="Scans scored 61–100"
            icon={ShieldAlert}
            tone="red"
          />
          <StatCard
            title="Reported Scams"
            value={metrics.reportedScams}
            subtitle="User-submitted incident reports"
            trend="Manage Reports →"
            trendUp={false}
            icon={Flag}
            tone="amber"
          />
        </div>

        {/* Platform Analytics */}
        <Reveal>
          <div className="grid grid-cols-1 lg:grid-cols-12 border border-border rounded-lg bg-card shadow-[var(--shadow-card)] divide-y lg:divide-y-0 lg:divide-x divide-border">
            <div className="lg:col-span-5 p-6 flex flex-col justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-foreground">
                  Platform Prediction Distribution
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Genuine (Low Risk) vs Medium vs Fraudulent (High Risk) scans
                </p>
              </div>
              <RiskDistributionChart stats={platformChartStats} />
            </div>

            <div className="lg:col-span-7 p-6 space-y-3">
              <div>
                <h3 className="text-sm font-semibold text-foreground">
                  Platform-Wide Triggered Fraud Indicators
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Frequency of flagged detection rules across all user scans
                </p>
              </div>
              <RiskCategoryChart analyses={analyses} />
            </div>
          </div>
        </Reveal>

        {/* Recent Platform Activity */}
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-display font-semibold text-foreground">
                Recent Platform Activity
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Latest scans, reported scams, and recruiter job submissions across all accounts
              </p>
            </div>
            <Link
              to="/admin/listings"
              className="inline-flex items-center gap-1 text-xs font-medium text-[var(--brand-primary)] hover:text-[var(--brand-secondary)] hover:underline"
            >
              Monitor Listings <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="border border-border rounded-lg bg-card divide-y divide-border">
            {activityFeed.length === 0 ? (
              <div className="p-8 text-center text-xs text-muted-foreground">
                No platform activity recorded yet.
              </div>
            ) : (
              activityFeed.map((evt) => (
                <div
                  key={evt.id}
                  className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 text-[11px] font-mono">
                      <span className="px-2 py-0.5 rounded bg-secondary border border-[var(--border-strong)] text-[var(--brand-primary)]">
                        {evt.type}
                      </span>
                      <span className="text-muted-foreground truncate">{evt.actor}</span>
                    </div>
                    <p className="text-sm font-medium text-foreground truncate">{evt.title}</p>
                    <p className="text-xs text-muted-foreground">{evt.detail}</p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    {evt.badgeScore !== undefined && (
                      <RiskBadge score={evt.badgeScore} level={evt.badgeLevel} />
                    )}
                    <span className="text-xs font-mono text-muted-foreground">
                      {formatDisplayDate(evt.timestamp, true)}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
