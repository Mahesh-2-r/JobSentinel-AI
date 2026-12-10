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
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { StatCard } from '../../components/shared/StatCard';
import { RiskBadge } from '../../components/shared/RiskBadge';
import { RiskDistributionChart } from '../../components/charts/RiskDistributionChart';
import { RiskCategoryChart } from '../../components/charts/RiskCategoryChart';
import { formatDisplayDate } from '../../utils/formatters';
import { useApp } from '../../context/AppContext';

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
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 pb-6 border-b border-[#8F9FA6]/16">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.16em] text-[#C8FF3D]">
              <span>Administrator Console</span>
              <span className="text-[#586972]">·</span>
              <span className="text-[#2EF2B8]">Authorized Platform View</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-display font-bold text-[#F2F6F5] tracking-tight">
              Monitor accounts, scam reports, and job listing moderation
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Button
              asChild
              className="rounded-md bg-[#C8FF3D] hover:bg-[#2EF2B8] text-[#080B0E] font-semibold"
            >
              <Link to="/admin/users">
                <Users className="w-4 h-4" />
                User Management
              </Link>
            </Button>
            <Button
              asChild
              variant="outline"
              className="rounded-md border-[#8F9FA6]/25 bg-[#0E1318] hover:bg-[#141B22] text-[#F2F6F5]"
            >
              <Link to="/admin/reports">
                <Flag className="w-4 h-4 text-[#FF4D6A]" />
                Scam Reports ({metrics.reportedScams})
              </Link>
            </Button>
            <Button
              asChild
              variant="outline"
              className="rounded-md border-[#8F9FA6]/25 bg-[#0E1318] hover:bg-[#141B22] text-[#F2F6F5]"
            >
              <Link to="/admin/listings">
                <ClipboardList className="w-4 h-4 text-[#2EF2B8]" />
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
        <div className="grid grid-cols-1 lg:grid-cols-12 border border-[#8F9FA6]/16 rounded-lg bg-[#0E1318] divide-y lg:divide-y-0 lg:divide-x divide-[#8F9FA6]/14">
          <div className="lg:col-span-5 p-6 flex flex-col justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-[#F2F6F5]">
                Platform Prediction Distribution
              </h3>
              <p className="text-xs text-[#8F9FA6] mt-0.5">
                Genuine (Low Risk) vs Medium vs Fraudulent (High Risk) scans
              </p>
            </div>
            <RiskDistributionChart stats={platformChartStats} />
          </div>

          <div className="lg:col-span-7 p-6 space-y-3">
            <div>
              <h3 className="text-sm font-semibold text-[#F2F6F5]">
                Platform-Wide Triggered Fraud Indicators
              </h3>
              <p className="text-xs text-[#8F9FA6] mt-0.5">
                Frequency of flagged detection rules across all user scans
              </p>
            </div>
            <RiskCategoryChart analyses={analyses} />
          </div>
        </div>

        {/* Recent Platform Activity */}
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-display font-semibold text-[#F2F6F5]">
                Recent Platform Activity
              </h3>
              <p className="text-xs text-[#8F9FA6] mt-0.5">
                Latest scans, reported scams, and recruiter job submissions across all accounts
              </p>
            </div>
            <Link
              to="/admin/listings"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#2EF2B8] hover:text-[#C8FF3D] hover:underline"
            >
              Monitor Listings <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="border border-[#8F9FA6]/16 rounded-lg bg-[#0E1318] divide-y divide-[#8F9FA6]/14">
            {activityFeed.length === 0 ? (
              <div className="p-8 text-center text-xs text-[#8F9FA6]">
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
                      <span className="px-2 py-0.5 rounded bg-[#141B22] border border-[#8F9FA6]/25 text-[#2EF2B8]">
                        {evt.type}
                      </span>
                      <span className="text-[#8F9FA6] truncate">{evt.actor}</span>
                    </div>
                    <p className="text-sm font-medium text-[#F2F6F5] truncate">{evt.title}</p>
                    <p className="text-xs text-[#8F9FA6]">{evt.detail}</p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    {evt.badgeScore !== undefined && (
                      <RiskBadge score={evt.badgeScore} level={evt.badgeLevel} />
                    )}
                    <span className="text-xs font-mono text-[#8F9FA6]">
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
