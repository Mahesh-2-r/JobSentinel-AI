import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bookmark, Download, ExternalLink, ScanSearch, Search, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { Button } from '@/components/ui/button';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { RiskBadge } from '../../components/shared/RiskBadge';
import { EmptyState } from '../../components/shared/EmptyState';
import { ConfirmDialog } from '../../components/shared/ConfirmDialog';
import { downloadAnalysisReport } from '../../services/analysis/analysisService';
import { useApp } from '../../context/AppContext';

export function SavedPage() {
  const { savedAnalyses, toggleSaveOpportunity } = useApp();
  const [search, setSearch] = useState('');
  const [riskFilter, setRiskFilter] = useState('all');
  const [removeTarget, setRemoveTarget] = useState(null);
  const navigate = useNavigate();

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return savedAnalyses.filter((item) => {
      const matchesSearch =
        !q ||
        item.input.jobTitle.toLowerCase().includes(q) ||
        item.input.companyName.toLowerCase().includes(q);
      const matchesRisk =
        riskFilter === 'all' ||
        (riskFilter === 'high' && item.riskScore >= 61) ||
        (riskFilter === 'medium' && item.riskScore >= 31 && item.riskScore < 61) ||
        (riskFilter === 'low' && item.riskScore < 31);
      return matchesSearch && matchesRisk;
    });
  }, [savedAnalyses, search, riskFilter]);

  return (
    <DashboardLayout
      title="Saved Opportunities"
      subtitle="Bookmarked job and internship risk reports persisted in localStorage"
    >
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#8F9FA6]/16">
          <p className="text-xs text-[#8F9FA6]">
            <span className="text-[#F2F6F5] font-semibold font-mono">{savedAnalyses.length}</span>{' '}
            saved {savedAnalyses.length === 1 ? 'opportunity' : 'opportunities'}
          </p>
          <Button
            asChild
            size="sm"
            className="rounded-md bg-[#C8FF3D] hover:bg-[#2EF2B8] text-[#080B0E] font-semibold"
          >
            <Link to="/analyze">
              <ScanSearch className="w-4 h-4" />
              Analyze Another
            </Link>
          </Button>
        </div>

        {savedAnalyses.length > 0 && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 text-[#8F9FA6] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search saved opportunities..."
                className="w-full h-9 pl-9 pr-3 rounded-md bg-[#0E1318] border border-[#8F9FA6]/22 text-sm text-[#F2F6F5] placeholder:text-[#586972] focus:outline-none focus:border-[#2EF2B8]"
              />
            </div>

            <select
              value={riskFilter}
              onChange={(e) => setRiskFilter(e.target.value)}
              aria-label="Filter saved by risk level"
              className="h-9 px-3 rounded-md bg-[#0E1318] border border-[#8F9FA6]/22 text-xs text-[#8F9FA6] focus:outline-none focus:border-[#2EF2B8] w-fit"
            >
              <option value="all">All Risk Levels</option>
              <option value="high">High Risk (61–100)</option>
              <option value="medium">Medium Risk (31–60)</option>
              <option value="low">Low Risk (0–30)</option>
            </select>
          </div>
        )}

        {savedAnalyses.length === 0 ? (
          <EmptyState
            icon={Bookmark}
            title="No saved opportunities yet"
            description="Bookmark any analysed job or internship from the dashboard, history, or results screen to keep it pinned here."
            actionLabel="Browse Analysis History"
            onAction={() => navigate('/history')}
            secondaryAction={
              <Button
                asChild
                variant="outline"
                className="rounded-md border-[#8F9FA6]/25 bg-transparent text-[#F2F6F5] hover:bg-[#141B22]"
              >
                <Link to="/analyze">Analyze a Job</Link>
              </Button>
            }
          />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={Search}
            title="No matching saved opportunities"
            description="Try clearing your search or switching the risk filter."
            actionLabel="Reset Filters"
            onAction={() => {
              setSearch('');
              setRiskFilter('all');
            }}
          />
        ) : (
          <div className="border border-[#8F9FA6]/16 rounded-lg bg-[#0E1318] divide-y divide-[#8F9FA6]/14">
            {filtered.map((item) => (
              <div
                key={item.id}
                className="p-5 sm:px-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-[#141B22]/65 transition-colors"
              >
                <div className="space-y-1.5 max-w-2xl">
                  <div className="flex flex-wrap items-center gap-3">
                    <RiskBadge score={item.riskScore} level={item.riskLevel} />
                    <span className="font-mono text-xs text-[#F2F6F5]">
                      {item.riskScore}
                      <span className="text-[#8F9FA6]">/100</span>
                    </span>
                    <span className="text-xs text-[#8F9FA6]">
                      {item.input.companyName} · {item.input.jobType}
                    </span>
                  </div>

                  <div>
                    <Link
                      to={`/results/${item.id}`}
                      className="text-base font-display font-semibold text-[#F2F6F5] hover:text-[#2EF2B8] transition-colors"
                    >
                      {item.input.jobTitle}
                    </Link>
                  </div>

                  <p className="text-xs text-[#8F9FA6] leading-relaxed line-clamp-1">
                    {item.explainableReasons?.[0]}
                  </p>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <Link
                    to={`/results/${item.id}`}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#2EF2B8] hover:text-[#C8FF3D] hover:underline"
                  >
                    <span>Open Report</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </Link>

                  <button
                    type="button"
                    onClick={() => {
                      downloadAnalysisReport(item);
                      toast.success('Report downloaded.');
                    }}
                    title="Download report"
                    className="p-1.5 rounded-md text-[#8F9FA6] hover:text-[#F2F6F5] hover:bg-[#1A232C] transition-colors"
                  >
                    <Download className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setRemoveTarget(item)}
                    title="Remove from saved"
                    className="p-1.5 rounded-md text-[#8F9FA6] hover:text-[#FF4D6A] hover:bg-[#FF4D6A]/12 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <ConfirmDialog
        isOpen={Boolean(removeTarget)}
        onClose={() => setRemoveTarget(null)}
        onConfirm={() => removeTarget && toggleSaveOpportunity(removeTarget.id)}
        title="Remove Saved Opportunity"
        message={
          removeTarget
            ? `Remove "${removeTarget.input.jobTitle}" from Saved Opportunities? (It stays in Analysis History.)`
            : ''
        }
        confirmLabel="Remove"
      />
    </DashboardLayout>
  );
}
