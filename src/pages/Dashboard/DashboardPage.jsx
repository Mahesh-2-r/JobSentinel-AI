import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Bookmark,
  BookOpen,
  ExternalLink,
  Flag,
  History,
  Layers,
  RotateCcw,
  ScanSearch,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { StatCard } from '../../components/shared/StatCard';
import { RiskBadge } from '../../components/shared/RiskBadge';
import { EmptyState } from '../../components/shared/EmptyState';
import { ConfirmDialog } from '../../components/shared/ConfirmDialog';
import { MagneticButton } from '../../components/motion/MagneticButton';
import { RiskDistributionChart } from '../../components/charts/RiskDistributionChart';
import { WeeklyActivityChart } from '../../components/charts/WeeklyActivityChart';
import { RiskCategoryChart } from '../../components/charts/RiskCategoryChart';
import { AnalysesTable } from '../../components/tables/AnalysesTable';
import { useApp } from '../../context/AppContext';

export function DashboardPage() {
  const {
    analyses,
    savedIds,
    savedAnalyses,
    stats,
    weeklyActivity,
    toggleSaveOpportunity,
    deleteAnalysis,
  } = useApp();
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [riskFilter, setRiskFilter] = useState('all');
  const navigate = useNavigate();

  const fraudPct = stats.total > 0 ? Math.round((stats.high / stats.total) * 100) : 0;
  const lowPct = stats.total > 0 ? Math.round((stats.low / stats.total) * 100) : 0;

  const toggleStatFilter = (filterKey) => {
    setRiskFilter((prev) => (prev === filterKey ? 'all' : filterKey));
  };

  return (
    <DashboardLayout
      title="Overview"
      subtitle="Live workspace metrics, risk distribution, saved jobs, and scan activity"
    >
      <div className="space-y-8">
        {/* Quick Access Command Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 pb-6 border-b border-[#8F9FA6]/16">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2.5 text-[11px] font-mono uppercase tracking-[0.16em] text-[#2EF2B8]">
              <span>Workspace Summary</span>
              <span className="text-[#586972]">·</span>
              <span className="text-[#C8FF3D]">Calculated From Account Data</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-display font-bold text-[#F2F6F5] tracking-tight">
              Check a new job opportunity or inspect recent risk trends
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <MagneticButton strength={0.15}>
              <Button
                asChild
                className="rounded-md bg-[#C8FF3D] hover:bg-[#2EF2B8] text-[#080B0E] font-semibold"
              >
                <Link to="/analyze">
                  <ScanSearch className="w-4 h-4" />
                  Check a Job
                </Link>
              </Button>
            </MagneticButton>
            <Button
              asChild
              variant="outline"
              className="rounded-md border-[#8F9FA6]/25 bg-[#0E1318] hover:bg-[#141B22] text-[#F2F6F5]"
            >
              <Link to="/report">
                <Flag className="w-4 h-4 text-[#FF4D6A]" />
                Report a Scam
              </Link>
            </Button>
            <Button
              asChild
              variant="ghost"
              className="rounded-md text-[#8F9FA6] hover:text-[#F2F6F5] hover:bg-[#141B22]"
            >
              <Link to="/awareness">
                <BookOpen className="w-4 h-4" />
                Safety Guide
              </Link>
            </Button>
          </div>
        </div>

        {/* 4 Exact Dashboard Statistics (Calculated From Real Data) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <StatCard
            title="Jobs Scanned"
            value={stats.total}
            subtitle="Total opportunities analysed"
            trend={stats.total === 0 ? 'No scans yet' : `${stats.medium} medium risk`}
            trendUp={stats.total > 0}
            icon={Layers}
            tone="mint"
            active={riskFilter === 'all'}
            onClick={() => setRiskFilter('all')}
          />
          <StatCard
            title="Fraud Detected"
            value={stats.high}
            subtitle="High-risk results (61–100)"
            trend={`${fraudPct}% of scans`}
            trendUp={false}
            icon={ShieldAlert}
            tone="red"
            active={riskFilter === 'high'}
            onClick={() => toggleStatFilter('high')}
          />
          <StatCard
            title="Saved Jobs"
            value={stats.saved}
            subtitle="Bookmarked opportunities"
            trend="Open Saved Jobs"
            trendUp
            icon={Bookmark}
            tone="blue"
            onClick={() => navigate('/saved')}
          />
          <StatCard
            title="Low-risk Results"
            value={stats.low}
            subtitle="Opportunities scored 0–30"
            trend={`${lowPct}% of scans`}
            trendUp
            icon={ShieldCheck}
            tone="emerald"
            active={riskFilter === 'low'}
            onClick={() => toggleStatFilter('low')}
          />
        </div>

        {/* Risk Distribution & Dynamic Telemetry Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-12 border border-[#8F9FA6]/16 rounded-lg bg-[#0E1318] divide-y lg:divide-y-0 lg:divide-x divide-[#8F9FA6]/14">
          <div className="lg:col-span-4 p-5 sm:p-6 flex flex-col justify-between gap-2">
            <div className="mb-2">
              <h3 className="text-sm font-semibold text-[#F2F6F5]">Risk Distribution</h3>
              <p className="text-xs text-[#8F9FA6] mt-0.5">
                Low, medium, and high risk breakdown
              </p>
            </div>
            <RiskDistributionChart stats={stats} />
          </div>

          <div className="lg:col-span-4 p-5 sm:p-6 gap-2">
            <div className="mb-3">
              <h3 className="text-sm font-semibold text-[#F2F6F5]">7-Day Scan Activity</h3>
              <p className="text-xs text-[#8F9FA6] mt-0.5">
                Derived from your actual scan timestamps
              </p>
            </div>
            <WeeklyActivityChart data={weeklyActivity} />
          </div>

          <div className="lg:col-span-4 p-5 sm:p-6 gap-2">
            <div className="mb-3">
              <h3 className="text-sm font-semibold text-[#F2F6F5]">Triggered Risk Pillars</h3>
              <p className="text-xs text-[#8F9FA6] mt-0.5">
                Indicators detected across your scans
              </p>
            </div>
            <RiskCategoryChart analyses={analyses} />
          </div>
        </div>

        {/* Recently Saved Jobs */}
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-display font-semibold text-[#F2F6F5]">
                Recently Saved Jobs
              </h3>
              <p className="text-xs text-[#8F9FA6] mt-0.5">
                Pinned opportunities with direct report and original link access
              </p>
            </div>
            <Link
              to="/saved"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#2EF2B8] hover:text-[#C8FF3D] hover:underline"
            >
              All Saved Jobs <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {savedAnalyses.length === 0 ? (
            <EmptyState
              icon={Bookmark}
              title="No saved jobs yet"
              description="Save analysed opportunities from Scan History or Result reports to access them quickly here."
              actionLabel="Check a Job"
              onAction={() => navigate('/analyze')}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 border border-[#8F9FA6]/16 rounded-lg bg-[#0E1318] divide-y md:divide-y-0 md:divide-x divide-[#8F9FA6]/14">
              {savedAnalyses.slice(0, 3).map((item) => {
                const rawUrl = item.input.applicationUrl || item.input.companyWebsite || '';
                const validUrl = /^https?:\/\//i.test(rawUrl.trim()) ? rawUrl.trim() : '';
                return (
                  <div key={item.id} className="p-5 flex flex-col justify-between gap-4">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <RiskBadge score={item.riskScore} level={item.riskLevel} />
                        <span className="font-mono text-xs text-[#F2F6F5]">
                          {item.riskScore}/100
                        </span>
                      </div>
                      <Link
                        to={`/results/${item.id}`}
                        className="block text-sm font-semibold text-[#F2F6F5] hover:text-[#2EF2B8] transition-colors truncate"
                      >
                        {item.input.jobTitle}
                      </Link>
                      <p className="text-xs text-[#8F9FA6] truncate">{item.input.companyName}</p>
                    </div>
                    <div className="pt-3 border-t border-[#8F9FA6]/12 flex items-center justify-between gap-2 text-xs">
                      <Link
                        to={`/results/${item.id}`}
                        className="text-[#2EF2B8] hover:text-[#C8FF3D] font-medium"
                      >
                        View Result →
                      </Link>
                      {validUrl && (
                        <a
                          href={validUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[#8F9FA6] hover:text-[#F2F6F5]"
                        >
                          Job URL <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Recent Job Analyses Table */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <div>
                <h3 className="text-base font-display font-semibold text-[#F2F6F5]">
                  Recent Job Analyses
                </h3>
                <p className="text-xs text-[#8F9FA6] mt-0.5">
                  Search, filter, sort, and inspect your scanned opportunities
                </p>
              </div>
              {riskFilter !== 'all' && (
                <button
                  type="button"
                  onClick={() => setRiskFilter('all')}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#141B22] border border-[#2EF2B8]/40 text-[11px] font-medium text-[#2EF2B8] hover:bg-[#1A232C]"
                >
                  <span>Filter: {riskFilter.toUpperCase()}</span>
                  <RotateCcw className="w-3 h-3" />
                </button>
              )}
            </div>
            <Link
              to="/history"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#2EF2B8] hover:text-[#C8FF3D] hover:underline"
            >
              <History className="w-3.5 h-3.5" />
              Scan History <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <AnalysesTable
            analyses={analyses}
            savedIds={savedIds}
            riskFilter={riskFilter}
            onRiskFilterChange={setRiskFilter}
            onToggleSave={toggleSaveOpportunity}
            onDeleteRequest={(item) => setDeleteTarget(item)}
            pageSize={5}
            onEmptyAction={() => navigate('/analyze')}
            emptyActionLabel="Check a Job"
          />
        </div>
      </div>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteAnalysis(deleteTarget.id)}
        title="Delete Scan Record"
        message={
          deleteTarget
            ? `Remove "${deleteTarget.input.jobTitle}" at ${deleteTarget.input.companyName} from your scan history?`
            : ''
        }
        confirmLabel="Delete Scan"
      />
    </DashboardLayout>
  );
}
