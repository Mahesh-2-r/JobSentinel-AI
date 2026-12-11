import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bookmark,
  BookmarkX,
  Calendar,
  ExternalLink,
  History,
  RotateCw,
  ScanSearch,
  Search,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { toast } from 'sonner';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { RiskBadge } from '@/components/common/RiskBadge';
import { useAnalysisContext } from '@/context/AnalysisContext';
import type { RiskLevel } from '@/types/analysis.types';

type RiskFilter = 'all' | RiskLevel;

function getSafeHref(url?: string): string | null {
  if (!url || !url.trim()) return null;
  try {
    const parsed = new URL(url.trim().startsWith('http') ? url.trim() : `https://${url.trim()}`);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.href;
    }
    return null;
  } catch {
    return null;
  }
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function SavedJobsPage() {
  const { scans, savedIds, removeSavedResult } = useAnalysisContext();
  const [search, setSearch] = useState('');
  const [riskFilter, setRiskFilter] = useState<RiskFilter>('all');

  const savedScans = useMemo(() => {
    const idSet = new Set(savedIds);
    return scans.filter((s) => idSet.has(s.id));
  }, [scans, savedIds]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return savedScans.filter((item) => {
      if (riskFilter !== 'all' && item.riskLevel !== riskFilter) return false;
      if (!q) return true;
      return (
        item.input.jobTitle.toLowerCase().includes(q) ||
        item.input.companyName.toLowerCase().includes(q) ||
        (item.input.recruiterEmail || '').toLowerCase().includes(q)
      );
    });
  }, [savedScans, search, riskFilter]);

  const highCount = savedScans.filter((s) => s.riskLevel === 'High').length;
  const lowCount = savedScans.filter((s) => s.riskLevel === 'Low').length;

  const handleRemove = (id: string, title: string) => {
    removeSavedResult(id);
    toast.success(`Removed "${title}" from Saved Jobs.`);
  };

  return (
    <DashboardLayout
      title="Saved Jobs"
      subtitle="Compare bookmarked opportunity evaluations and inspect flagged red flags"
    >
      <div className="space-y-6">
        {/* Top Summary Strip */}
        <div className="grid grid-cols-1 gap-4 sm:gap-6 sm:grid-cols-3">
          <Card className="p-6 flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[var(--text-secondary)]">
                Saved Opportunities
              </span>
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--emerald-soft)] text-[var(--emerald)] dark:text-[#66D1B6]">
                <Bookmark className="w-4 h-4" />
              </div>
            </div>
            <p className="font-display text-[32px] font-bold leading-none text-[var(--text-primary)] tabular-nums">
              {savedScans.length}
            </p>
          </Card>

          <Card className="p-6 flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[var(--text-secondary)]">
                Low-Risk Saved
              </span>
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--status-low-bg)] text-[var(--emerald)] dark:text-[#66D1B6]">
                <ShieldCheck className="w-4 h-4" />
              </div>
            </div>
            <p className="font-display text-[32px] font-bold leading-none text-[var(--text-primary)] tabular-nums">
              {lowCount}
            </p>
          </Card>

          <Card className="p-6 flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[var(--text-secondary)]">
                High-Risk Saved
              </span>
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--status-high-bg)] text-[#DC2626] dark:text-[#F87171]">
                <ShieldAlert className="w-4 h-4" />
              </div>
            </div>
            <p className="font-display text-[32px] font-bold leading-none text-[var(--text-primary)] tabular-nums">
              {highCount}
            </p>
          </Card>
        </div>

        {/* Search & Filter Toolbar */}
        <Card className="p-4 sm:p-5">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search saved opportunities by title, company, or email..."
                className="min-h-11 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--surface-card)] pl-9 pr-3.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--cool-gray)] focus:border-[var(--emerald)] focus:outline-none focus:ring-2 focus:ring-[var(--emerald)]/22"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <select
                aria-label="Filter saved jobs by risk tier"
                value={riskFilter}
                onChange={(e) => setRiskFilter(e.target.value as RiskFilter)}
                className="min-h-11 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-card)] px-3 text-xs font-semibold text-[var(--text-primary)] focus:border-[var(--emerald)] focus:outline-none focus:ring-2 focus:ring-[var(--emerald)]/22"
              >
                <option value="all">All Risk Tiers</option>
                <option value="Low">Low Risk</option>
                <option value="Medium">Medium Risk</option>
                <option value="High">High Risk</option>
              </select>

              <Button asChild variant="primary" size="md">
                <Link to="/job-seeker/scan">
                  <ScanSearch className="w-4 h-4" />
                  Scan a Job
                </Link>
              </Button>
            </div>
          </div>
        </Card>

        {/* Saved Items Grid or Empty State */}
        {savedScans.length === 0 ? (
          <Card className="p-10 sm:p-12 text-center space-y-4">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--emerald-soft)] text-[var(--emerald)] dark:text-[#66D1B6]">
              <Bookmark className="w-6 h-6" />
            </div>
            <div className="space-y-1.5">
              <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
                No Saved Job Evaluations Yet
              </h2>
              <p className="mx-auto max-w-md text-sm text-[var(--text-muted)]">
                Open any completed scan report and click &ldquo;Save Result&rdquo; to bookmark opportunities here for quick comparison.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <Button asChild variant="primary">
                <Link to="/job-seeker/scan">
                  <ScanSearch className="w-4 h-4" />
                  Scan New Posting
                </Link>
              </Button>
              <Button asChild variant="secondary">
                <Link to="/job-seeker/history">
                  <History className="w-4 h-4" />
                  View Scan History
                </Link>
              </Button>
            </div>
          </Card>
        ) : filtered.length === 0 ? (
          <Card className="p-10 text-center space-y-2">
            <p className="text-base font-bold text-[var(--text-primary)]">
              No saved opportunities match your filters
            </p>
            <p className="text-sm text-[var(--text-muted)]">
              Clear your search text or switch the risk tier selector.
            </p>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
            {filtered.map((item) => {
              const externalUrl = getSafeHref(item.input.jobUrl);
              return (
                <Card key={item.id} interactive className="h-full p-6 flex flex-col justify-between gap-5">
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <RiskBadge level={item.riskLevel} score={item.riskScore} />
                      <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                        <Calendar className="w-3.5 h-3.5" />
                        {formatDate(item.analyzedAt)}
                      </span>
                    </div>

                    <div>
                      <h3 className="text-base font-bold text-[var(--text-primary)] leading-snug">
                        {item.input.jobTitle}
                      </h3>
                      <p className="text-xs font-medium text-[var(--text-secondary)] mt-0.5">
                        {item.input.companyName || 'Company not specified'}
                      </p>
                    </div>

                    <p className="text-xs leading-relaxed text-[var(--text-muted)] line-clamp-3">
                      {item.explanation}
                    </p>

                    <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-bg)] px-3 py-2 text-[11px] space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[var(--text-muted)]">Recruiter</span>
                        <span className="font-mono text-[var(--text-primary)] truncate">
                          {item.input.recruiterEmail || 'Not disclosed'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[var(--text-muted)]">Indicators</span>
                        <span className="font-semibold text-[var(--text-primary)] tabular-nums">
                          {item.indicators.length} detected
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[var(--border-subtle)]">
                    <div className="flex flex-wrap items-center gap-2">
                      <Button asChild variant="primary" size="sm">
                        <Link to={`/job-seeker/analysis/${item.id}`}>Inspect Report</Link>
                      </Button>
                      <Button asChild variant="outline" size="sm">
                        <Link to={`/job-seeker/scan?rescan=${encodeURIComponent(item.id)}`}>
                          <RotateCw className="w-3.5 h-3.5" />
                          Scan Again
                        </Link>
                      </Button>
                      {externalUrl && (
                        <Button asChild variant="outline" size="sm">
                          <a href={externalUrl} target="_blank" rel="noopener noreferrer">
                            <ExternalLink className="w-3.5 h-3.5" />
                            Job URL
                          </a>
                        </Button>
                      )}
                    </div>

                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      aria-label={`Remove ${item.input.jobTitle} from saved`}
                      onClick={() => handleRemove(item.id, item.input.jobTitle)}
                      className="text-[#DC2626] hover:bg-[var(--status-high-bg)]"
                    >
                      <BookmarkX className="w-4 h-4" />
                      Remove
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
