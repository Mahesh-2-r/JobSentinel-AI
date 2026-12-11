import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  RotateCw,
  ScanSearch,
  Search,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { RiskBadge } from '@/components/common/RiskBadge';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { useAnalysisContext } from '@/context/AnalysisContext';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import type { AnalysisResult, RiskLevel } from '@/types/analysis.types';

type SortOption = 'date-desc' | 'date-asc' | 'score-desc' | 'score-asc';
type RiskFilter = 'all' | RiskLevel;

const PAGE_SIZE = 5;

function formatDate(iso: string): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;
  return dt.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function StudentHistoryPage() {
  const { scans, deleteScan } = useAnalysisContext();

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search, 200);
  const [riskFilter, setRiskFilter] = useState<RiskFilter>('all');
  const [sortBy, setSortBy] = useState<SortOption>('date-desc');
  const [page, setPage] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState<AnalysisResult | null>(null);

  const filtered = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    return scans
      .filter((item) => {
        const matchesSearch =
          !q ||
          item.input.jobTitle.toLowerCase().includes(q) ||
          item.input.companyName.toLowerCase().includes(q) ||
          (item.input.recruiterEmail || '').toLowerCase().includes(q);
        const matchesRisk = riskFilter === 'all' || item.riskLevel === riskFilter;
        return matchesSearch && matchesRisk;
      })
      .sort((a, b) => {
        if (sortBy === 'date-asc') {
          return new Date(a.analyzedAt).getTime() - new Date(b.analyzedAt).getTime();
        }
        if (sortBy === 'score-desc') return b.riskScore - a.riskScore;
        if (sortBy === 'score-asc') return a.riskScore - b.riskScore;
        return new Date(b.analyzedAt).getTime() - new Date(a.analyzedAt).getTime();
      });
  }, [scans, debouncedSearch, riskFilter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageItems = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  return (
    <DashboardLayout
      title="Scan History"
      subtitle="Search, filter, sort, and inspect your previous job risk analyses"
    >
      <div className="space-y-6">
        {/* Controls Card */}
        <Card className="p-4 sm:p-5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search by job title, company, or recruiter email..."
                className="min-h-11 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--surface-card)] pl-9 pr-3.5 text-base sm:text-sm text-[var(--text-primary)] placeholder:text-[var(--cool-gray)] transition-[border-color,box-shadow] duration-200 focus:border-[var(--emerald)] focus:outline-none focus:ring-2 focus:ring-[var(--emerald)]/22"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <select
                aria-label="Filter by risk level"
                value={riskFilter}
                onChange={(e) => {
                  setRiskFilter(e.target.value as RiskFilter);
                  setPage(1);
                }}
                className="min-h-11 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-card)] px-3 text-xs font-semibold text-[var(--text-primary)] focus:border-[var(--emerald)] focus:outline-none focus:ring-2 focus:ring-[var(--emerald)]/22"
              >
                <option value="all">All Risk Tiers</option>
                <option value="Low">Low Risk</option>
                <option value="Medium">Medium Risk</option>
                <option value="High">High Risk</option>
              </select>

              <select
                aria-label="Sort scans"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="min-h-11 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-card)] px-3 text-xs font-semibold text-[var(--text-primary)] focus:border-[var(--emerald)] focus:outline-none focus:ring-2 focus:ring-[var(--emerald)]/22"
              >
                <option value="date-desc">Newest First</option>
                <option value="date-asc">Oldest First</option>
                <option value="score-desc">Highest Risk Score</option>
                <option value="score-asc">Lowest Risk Score</option>
              </select>

              <Button asChild variant="primary" size="md">
                <Link to="/job-seeker/scan">
                  <ScanSearch className="w-4 h-4" />
                  New Scan
                </Link>
              </Button>
            </div>
          </div>
        </Card>

        {/* Results Table / Responsive Cards */}
        <Card className="overflow-hidden">
          {pageItems.length === 0 ? (
            <div className="p-12 text-center space-y-3">
              <p className="text-base font-bold text-[var(--text-primary)]">No matching scans found</p>
              <p className="text-sm text-[var(--text-muted)]">
                Adjust your search or risk filter, or scan a new job posting.
              </p>
              <Button asChild variant="primary" size="sm">
                <Link to="/job-seeker/scan">Scan a Job</Link>
              </Button>
            </div>
          ) : (
            <>
              {/* Stacked Cards on Mobile (< md) */}
              <div className="divide-y divide-[var(--border-subtle)] md:hidden">
                {pageItems.map((item) => (
                  <div key={item.id} className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <Link
                          to={`/job-seeker/analysis/${item.id}`}
                          className="block truncate text-sm font-semibold text-[var(--text-primary)] hover:text-[var(--emerald)] dark:hover:text-[#66D1B6]"
                        >
                          {item.input.jobTitle}
                        </Link>
                        <p className="truncate text-xs text-[var(--text-muted)] mt-0.5">
                          {item.input.companyName}
                          {item.input.recruiterEmail ? ` · ${item.input.recruiterEmail}` : ''}
                        </p>
                      </div>
                      <RiskBadge level={item.riskLevel} score={item.riskScore} />
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="font-mono text-xs text-[var(--text-muted)]">
                        {formatDate(item.analyzedAt)}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <Button asChild variant="secondary" size="sm">
                          <Link to={`/job-seeker/analysis/${item.id}`}>
                            View Result
                            <ExternalLink className="w-3.5 h-3.5" />
                          </Link>
                        </Button>
                        <Button asChild variant="outline" size="sm">
                          <Link to={`/job-seeker/scan?rescan=${encodeURIComponent(item.id)}`}>
                            <RotateCw className="w-3.5 h-3.5" />
                            Re-scan
                          </Link>
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label={`Delete ${item.input.jobTitle}`}
                          onClick={() => setDeleteTarget(item)}
                          className="text-[var(--text-muted)] hover:text-[#DC2626]"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Full Table on Tablet / Desktop (>= md) */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-[var(--border-subtle)] bg-[var(--surface-bg)] text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    <tr>
                      <th className="px-5 py-3.5">Job &amp; Company</th>
                      <th className="px-5 py-3.5">Risk Tier</th>
                      <th className="px-5 py-3.5">Analyzed</th>
                      <th className="px-5 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    {pageItems.map((item) => (
                      <tr key={item.id} className="hover:bg-[var(--surface-subtle)]/80 transition-colors">
                        <td className="px-5 py-4">
                          <Link
                            to={`/job-seeker/analysis/${item.id}`}
                            className="font-semibold text-[var(--text-primary)] hover:text-[var(--emerald)] dark:hover:text-[#66D1B6] transition-colors"
                          >
                            {item.input.jobTitle}
                          </Link>
                          <p className="text-xs text-[var(--text-muted)] mt-0.5">
                            {item.input.companyName}
                            {item.input.recruiterEmail ? ` · ${item.input.recruiterEmail}` : ''}
                          </p>
                        </td>
                        <td className="px-5 py-4">
                          <RiskBadge level={item.riskLevel} score={item.riskScore} />
                        </td>
                        <td className="px-5 py-4 font-mono text-xs text-[var(--text-muted)]">
                          {formatDate(item.analyzedAt)}
                        </td>
                        <td className="px-5 py-4 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <Button asChild variant="secondary" size="sm">
                              <Link to={`/job-seeker/analysis/${item.id}`}>
                                View Result
                                <ExternalLink className="w-3.5 h-3.5" />
                              </Link>
                            </Button>
                            <Button asChild variant="outline" size="sm">
                              <Link to={`/job-seeker/scan?rescan=${encodeURIComponent(item.id)}`}>
                                <RotateCw className="w-3.5 h-3.5" />
                                Scan Again
                              </Link>
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              aria-label={`Delete ${item.input.jobTitle}`}
                              onClick={() => setDeleteTarget(item)}
                              className="text-[var(--text-muted)] hover:text-[#DC2626]"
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

              {/* Pagination Footer */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] bg-[var(--surface-bg)] px-5 py-3.5 text-xs text-[var(--text-muted)]">
                <span>
                  Showing {(currentPage - 1) * PAGE_SIZE + 1}–
                  {Math.min(currentPage * PAGE_SIZE, filtered.length)} of {filtered.length} result(s)
                </span>
                <div className="flex items-center gap-1.5">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={currentPage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    <ChevronLeft className="w-4 h-4" />
                    Prev
                  </Button>
                  <span className="px-2 font-mono font-semibold text-[var(--text-primary)]">
                    {currentPage} / {totalPages}
                  </span>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={currentPage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  >
                    Next
                    <ChevronRight className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </>
          )}
        </Card>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Scan History Entry"
        description={
          deleteTarget
            ? `Are you sure you want to remove "${deleteTarget.input.jobTitle}" at ${deleteTarget.input.companyName} from your scan history?`
            : ''
        }
        onConfirm={() => {
          if (deleteTarget) {
            deleteScan(deleteTarget.id);
            toast.success(`Removed "${deleteTarget.input.jobTitle}" from scan history.`);
          }
        }}
      />
    </DashboardLayout>
  );
}
