import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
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
import { ConfirmDialog } from '../../components/shared/ConfirmDialog';
import { MagneticButton } from '../../components/motion/MagneticButton';
import { RiskDistributionChart } from '../../components/charts/RiskDistributionChart';
import { WeeklyActivityChart } from '../../components/charts/WeeklyActivityChart';
import { RiskCategoryChart } from '../../components/charts/RiskCategoryChart';
import { AnalysesTable } from '../../components/tables/AnalysesTable';
import { WEEKLY_ACTIVITY_DATA } from '../../data/mockData';
import { useApp } from '../../context/AppContext';

export function DashboardPage() {
  const { analyses, savedIds, stats, toggleSaveOpportunity, deleteAnalysis } = useApp();
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [riskFilter, setRiskFilter] = useState('all');
  const navigate = useNavigate();

  const highPct = stats.total > 0 ? Math.round((stats.high / stats.total) * 100) : 0;
  const lowPct = stats.total > 0 ? Math.round((stats.low / stats.total) * 100) : 0;

  const toggleStatFilter = (filterKey) => {
    setRiskFilter((prev) => (prev === filterKey ? 'all' : filterKey));
  };

  return (
    <DashboardLayout
      title="Threat Intelligence Command Center"
      subtitle="Monitor analysed opportunities, risk distributions, and detected fraud patterns"
    >
      <div className="space-y-8">
        {/* Command Action Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 pb-6 border-b border-[#8F9FA6]/16">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2.5 text-[11px] font-mono uppercase tracking-[0.16em] text-[#2EF2B8]">
              <span>Workspace Overview</span>
              <span className="text-[#586972]">·</span>
              <span className="text-[#C8FF3D]">Live Demo Telemetry</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-display font-bold text-[#F2F6F5] tracking-tight">
              Evaluate an opportunity or filter stored reports below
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
                  Analyze a Job
                </Link>
              </Button>
            </MagneticButton>
            <Button
              asChild
              variant="outline"
              className="rounded-md border-[#8F9FA6]/25 bg-[#0E1318] hover:bg-[#141B22] text-[#F2F6F5]"
            >
              <Link to="/history">
                <History className="w-4 h-4 text-[#2EF2B8]" />
                History
              </Link>
            </Button>
            <Button
              asChild
              variant="ghost"
              className="rounded-md text-[#8F9FA6] hover:text-[#F2F6F5] hover:bg-[#141B22]"
            >
              <Link to="/awareness">
                <BookOpen className="w-4 h-4" />
                Scam Guide
              </Link>
            </Button>
          </div>
        </div>

        {/* 4 Interactive KPI Tiles */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <StatCard
            title="Total Analyses"
            value={stats.total}
            subtitle="Click to show all records"
            trend="+3 this week"
            trendUp
            icon={Layers}
            tone="mint"
            active={riskFilter === 'all'}
            onClick={() => setRiskFilter('all')}
          />
          <StatCard
            title="High Risk"
            value={stats.high}
            subtitle="Score 61–100 (click to filter)"
            trend={`${highPct}% of total`}
            trendUp={false}
            icon={ShieldAlert}
            tone="red"
            active={riskFilter === 'high'}
            onClick={() => toggleStatFilter('high')}
          />
          <StatCard
            title="Medium Risk"
            value={stats.medium}
            subtitle="Score 31–60 (click to filter)"
            trend="Verify sources"
            trendUp={false}
            icon={AlertTriangle}
            tone="amber"
            active={riskFilter === 'medium'}
            onClick={() => toggleStatFilter('medium')}
          />
          <StatCard
            title="Low Risk"
            value={stats.low}
            subtitle="Score 0–30 (click to filter)"
            trend={`${lowPct}% of total`}
            trendUp
            icon={ShieldCheck}
            tone="emerald"
            active={riskFilter === 'low'}
            onClick={() => toggleStatFilter('low')}
          />
        </div>

        {/* Unified Telemetry Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 border border-[#8F9FA6]/16 rounded-lg bg-[#0E1318] divide-y lg:divide-y-0 lg:divide-x divide-[#8F9FA6]/14">
          <div className="lg:col-span-4 p-5 sm:p-6 flex flex-col justify-between gap-2">
            <div className="mb-2">
              <h3 className="text-sm font-semibold text-[#F2F6F5]">Risk Distribution</h3>
              <p className="text-xs text-[#8F9FA6] mt-0.5">
                Low, medium, and high risk proportions
              </p>
            </div>
            <RiskDistributionChart stats={stats} />
          </div>

          <div className="lg:col-span-4 p-5 sm:p-6 gap-2">
            <div className="mb-3">
              <h3 className="text-sm font-semibold text-[#F2F6F5]">Weekly Activity</h3>
              <p className="text-xs text-[#8F9FA6] mt-0.5">
                Illustrative 7-day scanning volume
              </p>
            </div>
            <WeeklyActivityChart data={WEEKLY_ACTIVITY_DATA} />
          </div>

          <div className="lg:col-span-4 p-5 sm:p-6 gap-2">
            <div className="mb-3">
              <h3 className="text-sm font-semibold text-[#F2F6F5]">Risk Category Breakdown</h3>
              <p className="text-xs text-[#8F9FA6] mt-0.5">
                Triggered rules across stored reports
              </p>
            </div>
            <RiskCategoryChart analyses={analyses} />
          </div>
        </div>

        {/* Recent Analyses Section */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <div>
                <h3 className="text-base font-display font-semibold text-[#F2F6F5]">
                  Recent Analysis History
                </h3>
                <p className="text-xs text-[#8F9FA6] mt-0.5">
                  Search, filter, sort, and inspect full risk reports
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
              Full History <ArrowRight className="w-3.5 h-3.5" />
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
          />
        </div>
      </div>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteAnalysis(deleteTarget.id)}
        title="Delete Analysis Entry"
        message={
          deleteTarget
            ? `Remove "${deleteTarget.input.jobTitle}" at ${deleteTarget.input.companyName} from your analysis history?`
            : ''
        }
        confirmLabel="Delete Entry"
      />
    </DashboardLayout>
  );
}
