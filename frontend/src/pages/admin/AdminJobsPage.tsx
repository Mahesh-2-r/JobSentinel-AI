import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ExternalLink,
  Layers,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { RiskBadge } from '@/components/common/RiskBadge';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { useAnalysisContext } from '@/context/AnalysisContext';
import { USE_MOCK } from '@/services/api';
import { fetchAdminJobsViaApi } from '@/services/platform.service';
import type { RiskLevel } from '@/types/analysis.types';

interface MonitoredJobRow {
  analysisId: string;
  jobTitle: string;
  companyName: string;
  prediction: string;
  fraudRiskScore: number;
  riskLevel: RiskLevel;
  indicatorCount: number;
  modelName: string;
  createdAt: string;
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function AdminJobsPage() {
  const { scans, deleteScan } = useAnalysisContext();
  const [rows, setRows] = useState<MonitoredJobRow[]>([]);
  const [search, setSearch] = useState('');
  const [riskFilter, setRiskFilter] = useState<'all' | RiskLevel>('all');
  const [loading, setLoading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<MonitoredJobRow | null>(null);

  const loadJobs = useCallback(async () => {
    if (USE_MOCK) {
      setRows(
        scans.map((s) => ({
          analysisId: s.id,
          jobTitle: s.input.jobTitle,
          companyName: s.input.companyName || 'Not specified',
          prediction: s.riskLevel === 'Low' ? 'Genuine' : 'Potentially Fraudulent',
          fraudRiskScore: s.riskScore,
          riskLevel: s.riskLevel,
          indicatorCount: s.indicators.length,
          modelName: s.isSimulatedDemo ? 'heuristic-demo' : 'fastapi-pipeline',
          createdAt: s.analyzedAt,
        }))
      );
      return;
    }

    setLoading(true);
    try {
      const res = await fetchAdminJobsViaApi({
        limit: 100,
        risk_level: riskFilter === 'all' ? undefined : riskFilter,
        q: search.trim() || undefined,
      });
      setRows(
        res.items.map((item) => ({
          analysisId: item.analysis_id,
          jobTitle: item.job_title,
          companyName: item.company_name || 'Not specified',
          prediction: item.prediction,
          fraudRiskScore: item.fraud_risk_score,
          riskLevel: item.risk_level,
          indicatorCount: item.indicator_count,
          modelName: item.model_name,
          createdAt: item.created_at,
        }))
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to load monitored jobs.');
    } finally {
      setLoading(false);
    }
  }, [riskFilter, scans, search]);

  useEffect(() => {
    loadJobs();
  }, [loadJobs]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (riskFilter !== 'all' && r.riskLevel !== riskFilter) return false;
      if (!q) return true;
      return (
        r.jobTitle.toLowerCase().includes(q) ||
        r.companyName.toLowerCase().includes(q) ||
        r.analysisId.toLowerCase().includes(q)
      );
    });
  }, [rows, search, riskFilter]);

  const highCount = rows.filter((r) => r.riskLevel === 'High').length;
  const lowCount = rows.filter((r) => r.riskLevel === 'Low').length;

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    setDeleteTarget(null);
    deleteScan(target.analysisId);
    setRows((prev) => prev.filter((r) => r.analysisId !== target.analysisId));
    toast.success(`Removed analysis "${target.jobTitle}".`);
  };

  return (
    <DashboardLayout
      role="admin"
      title="Job Monitoring"
      subtitle="Inspect cross-platform evaluated job postings, fraud scores, and triggered indicators"
    >
      <div className="space-y-6">
        {/* KPI Summary */}
        <div className="grid grid-cols-1 gap-4 sm:gap-6 sm:grid-cols-3">
          <Card className="p-6 flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[var(--text-secondary)]">
                Analyzed Listings
              </span>
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--emerald-soft)] text-[var(--emerald)] dark:text-[#66D1B6]">
                <Layers className="w-4 h-4" />
              </div>
            </div>
            <p className="font-display text-[32px] font-bold leading-none text-[var(--text-primary)] tabular-nums">
              {rows.length}
            </p>
          </Card>

          <Card className="p-6 flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[var(--text-secondary)]">
                High Risk Flagged
              </span>
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--status-high-bg)] text-[#DC2626] dark:text-[#F87171]">
                <ShieldAlert className="w-4 h-4" />
              </div>
            </div>
            <p className="font-display text-[32px] font-bold leading-none text-[var(--text-primary)] tabular-nums">
              {highCount}
            </p>
          </Card>

          <Card className="p-6 flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[var(--text-secondary)]">
                Low Risk Verified Cues
              </span>
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--status-low-bg)] text-[var(--emerald)] dark:text-[#66D1B6]">
                <ShieldCheck className="w-4 h-4" />
              </div>
            </div>
            <p className="font-display text-[32px] font-bold leading-none text-[var(--text-primary)] tabular-nums">
              {lowCount}
            </p>
          </Card>
        </div>

        {/* Search Toolbar */}
        <Card className="p-4 sm:p-5">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search monitored postings by title, company, or analysis ID..."
                className="min-h-11 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--surface-card)] pl-9 pr-3.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--cool-gray)] focus:border-[var(--emerald)] focus:outline-none focus:ring-2 focus:ring-[var(--emerald)]/22"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <select
                aria-label="Filter jobs by risk tier"
                value={riskFilter}
                onChange={(e) => setRiskFilter(e.target.value as typeof riskFilter)}
                className="min-h-11 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-card)] px-3 text-xs font-semibold text-[var(--text-primary)]"
              >
                <option value="all">All Risk Tiers</option>
                <option value="Low">Low Risk</option>
                <option value="Medium">Medium Risk</option>
                <option value="High">High Risk</option>
              </select>

              <Button type="button" variant="secondary" size="md" onClick={loadJobs} disabled={loading}>
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                Sync Feed
              </Button>
            </div>
          </div>
        </Card>

        {/* Monitored Postings Table */}
        <Card className="overflow-hidden">
          {filtered.length === 0 ? (
            <div className="p-12 text-center space-y-2">
              <p className="text-base font-bold text-[var(--text-primary)]">
                No analyzed job postings recorded yet
              </p>
              <p className="text-sm text-[var(--text-muted)]">
                Postings evaluated through the public or job seeker scanner appear here automatically.
              </p>
            </div>
          ) : (
            <div className="enh-table-wrap">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] bg-[var(--surface-bg)] text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    <th>Opportunity</th>
                    <th>Prediction</th>
                    <th>Risk Score</th>
                    <th>Signals</th>
                    <th>Analyzed</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)] text-sm">
                  {filtered.map((item) => (
                    <tr key={item.analysisId}>
                      <td>
                        <div className="min-w-0">
                          <Link
                            to={`/analysis/${item.analysisId}`}
                            className="font-semibold text-[var(--text-primary)] hover:text-[var(--emerald)] dark:hover:text-[#66D1B6]"
                          >
                            {item.jobTitle}
                          </Link>
                          <p className="text-xs text-[var(--text-muted)]">
                            {item.companyName} · <span className="font-mono">{item.analysisId}</span>
                          </p>
                        </div>
                      </td>
                      <td>
                        <Badge
                          variant={item.prediction === 'Genuine' ? 'low' : 'high'}
                          className="text-[11px]"
                        >
                          {item.prediction}
                        </Badge>
                      </td>
                      <td>
                        <RiskBadge level={item.riskLevel} score={item.fraudRiskScore} />
                      </td>
                      <td className="font-mono text-xs text-[var(--text-secondary)] tabular-nums">
                        {item.indicatorCount} flag(s)
                      </td>
                      <td className="font-mono text-xs text-[var(--text-muted)] tabular-nums">
                        {formatDate(item.createdAt)}
                      </td>
                      <td>
                        <div className="flex items-center justify-end gap-2">
                          <Button asChild variant="outline" size="sm">
                            <Link to={`/analysis/${item.analysisId}`}>
                              Inspect
                              <ExternalLink className="w-3.5 h-3.5" />
                            </Link>
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            aria-label={`Delete ${item.jobTitle}`}
                            onClick={() => setDeleteTarget(item)}
                            className="text-[#DC2626] hover:bg-[var(--status-high-bg)]"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Remove analyzed job record?"
        description={
          deleteTarget
            ? `Delete analysis "${deleteTarget.jobTitle}" (${deleteTarget.analysisId}) from monitoring storage?`
            : ''
        }
        confirmLabel="Delete Record"
        onConfirm={handleConfirmDelete}
      />
    </DashboardLayout>
  );
}
