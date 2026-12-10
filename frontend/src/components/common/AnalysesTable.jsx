import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowUpDown, Bookmark, ExternalLink, Search, Trash2 } from 'lucide-react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { ContinuousPagination } from '@/components/common/continuous-pagination';
import { RiskBadge } from '@/components/common/RiskBadge';
import { EmptyState } from '@/components/common/EmptyState';
import { usePagination } from '@/hooks/usePagination';
import { formatDisplayDate } from '@/lib/formatters';

export function AnalysesTable({
  analyses = [],
  savedIds = [],
  onToggleSave,
  onDeleteRequest,
  showControls = true,
  pageSize = 5,
  initialSearch = '',
  riskFilter: controlledRiskFilter,
  onRiskFilterChange,
  emptyTitle = 'No analyses found',
  emptyDescription = 'Submit a job or internship opportunity to generate an indicative risk report.',
  onEmptyAction,
  emptyActionLabel = 'Analyze Opportunity',
}) {
  const [search, setSearch] = useState(initialSearch);
  const [internalRiskFilter, setInternalRiskFilter] = useState('all');
  const [sortBy, setSortBy] = useState('date-desc');

  const riskFilter = controlledRiskFilter ?? internalRiskFilter;
  const setRiskFilter = (val) => {
    setInternalRiskFilter(val);
    onRiskFilterChange?.(val);
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return analyses
      .filter((item) => {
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
      })
      .sort((a, b) => {
        if (sortBy === 'date-asc') return new Date(a.analyzedAt) - new Date(b.analyzedAt);
        if (sortBy === 'score-desc') return b.riskScore - a.riskScore;
        if (sortBy === 'score-asc') return a.riskScore - b.riskScore;
        return new Date(b.analyzedAt) - new Date(a.analyzedAt);
      });
  }, [analyses, search, riskFilter, sortBy]);

  const { page, setPage, totalPages, paginatedItems } = usePagination(filtered, pageSize);

  return (
    <div className="space-y-4">
      {showControls && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search job title or company..."
              className="w-full h-9 pl-9 pr-3 rounded-md bg-background border border-[var(--border-strong)] text-sm text-foreground placeholder:text-[var(--text-subtle)] focus:outline-none focus:border-[var(--brand-primary)] transition-colors"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={riskFilter}
              onChange={(e) => {
                setRiskFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by risk level"
              className="h-9 px-3 rounded-md bg-background border border-[var(--border-strong)] text-xs text-muted-foreground focus:outline-none focus:border-[var(--brand-primary)]"
            >
              <option value="all">All Risk Levels</option>
              <option value="high">High Risk (61–100)</option>
              <option value="medium">Medium Risk (31–60)</option>
              <option value="low">Low Risk (0–30)</option>
            </select>

            <div className="relative flex items-center">
              <ArrowUpDown className="w-3.5 h-3.5 text-muted-foreground absolute left-2.5 pointer-events-none" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                aria-label="Sort analyses"
                className="h-9 pl-8 pr-3 rounded-md bg-background border border-[var(--border-strong)] text-xs text-muted-foreground focus:outline-none focus:border-[var(--brand-primary)]"
              >
                <option value="date-desc">Newest First</option>
                <option value="date-asc">Oldest First</option>
                <option value="score-desc">Highest Risk Score</option>
                <option value="score-asc">Lowest Risk Score</option>
              </select>
            </div>
          </div>
        </div>
      )}

      {filtered.length === 0 ? (
        <EmptyState
          icon={Search}
          title={emptyTitle}
          description={emptyDescription}
          actionLabel={onEmptyAction ? emptyActionLabel : undefined}
          onAction={onEmptyAction}
        />
      ) : (
        <>
          <motion.div
            key={`${riskFilter}-${sortBy}-${page}`}
            initial={{ opacity: 0.72 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
            className="rounded-lg border border-border bg-card shadow-[var(--shadow-card)] overflow-hidden"
          >
            <Table>
              <TableHeader>
                <TableRow className="border-border hover:bg-transparent bg-secondary">
                  <TableHead className="text-[11px] font-mono font-semibold uppercase tracking-wider text-muted-foreground">
                    Job Title
                  </TableHead>
                  <TableHead className="text-[11px] font-mono font-semibold uppercase tracking-wider text-muted-foreground">
                    Company
                  </TableHead>
                  <TableHead className="text-[11px] font-mono font-semibold uppercase tracking-wider text-muted-foreground hidden md:table-cell">
                    Date
                  </TableHead>
                  <TableHead className="text-[11px] font-mono font-semibold uppercase tracking-wider text-muted-foreground">
                    Risk Score
                  </TableHead>
                  <TableHead className="text-[11px] font-mono font-semibold uppercase tracking-wider text-muted-foreground">
                    Risk Level
                  </TableHead>
                  <TableHead className="text-[11px] font-mono font-semibold uppercase tracking-wider text-muted-foreground text-right">
                    Actions
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginatedItems.map((item) => {
                  const isSaved = savedIds.includes(item.id);
                  return (
                    <TableRow
                      key={item.id}
                      className="border-border hover:bg-secondary/75 transition-colors duration-150"
                    >
                      <TableCell className="py-3.5">
                        <Link
                          to={`/results/${item.id}`}
                          className="font-medium text-foreground hover:text-[var(--brand-primary)] transition-colors block truncate max-w-[240px]"
                        >
                          <motion.span layoutId={`job-title-${item.id}`} className="inline-block">
                            {item.input.jobTitle}
                          </motion.span>
                        </Link>
                        <span className="text-[11px] text-muted-foreground">
                          {item.input.jobType} • {item.input.workMode}
                        </span>
                      </TableCell>
                      <TableCell className="text-muted-foreground">{item.input.companyName}</TableCell>
                      <TableCell className="text-xs text-muted-foreground hidden md:table-cell whitespace-nowrap">
                        {formatDisplayDate(item.analyzedAt)}
                      </TableCell>
                      <TableCell className="font-mono">
                        <span className="font-semibold text-foreground">{item.riskScore}</span>
                        <span className="text-xs text-muted-foreground">/100</span>
                      </TableCell>
                      <TableCell>
                        <motion.span layoutId={`risk-badge-${item.id}`} className="inline-flex">
                          <RiskBadge score={item.riskScore} level={item.riskLevel} />
                        </motion.span>
                      </TableCell>
                      <TableCell className="text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          {onToggleSave && (
                            <button
                              type="button"
                              onClick={() => onToggleSave(item.id)}
                              title={isSaved ? 'Remove from saved' : 'Save opportunity'}
                              className={`p-1.5 rounded-md border transition-colors ${
                                isSaved
                                  ? 'bg-[var(--brand-primary)]/14 border-[var(--brand-primary)]/40 text-[var(--brand-primary)]'
                                  : 'border-transparent text-muted-foreground hover:text-foreground hover:bg-[var(--bg-hover)]'
                              }`}
                            >
                              <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
                            </button>
                          )}
                          <Link
                            to={`/results/${item.id}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium bg-secondary hover:bg-[var(--bg-hover)] text-foreground hover:text-[var(--brand-primary)] border border-border hover:border-[var(--brand-primary)]/40 transition-colors"
                          >
                            <span>View Report</span>
                            <ExternalLink className="w-3 h-3" />
                          </Link>
                          {onDeleteRequest && (
                            <button
                              type="button"
                              onClick={() => onDeleteRequest(item)}
                              title="Delete analysis"
                              className="p-1.5 rounded-md text-muted-foreground hover:text-[var(--risk-high)] hover:bg-[var(--risk-high-bg)] transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </motion.div>

          {totalPages > 1 && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-1">
              <p className="text-xs text-muted-foreground">
                Page <span className="text-foreground font-mono">{page}</span> of{' '}
                <span className="text-foreground font-mono">{totalPages}</span> ({filtered.length}{' '}
                results)
              </p>
              <ContinuousPagination page={page} totalPages={totalPages} onPageChange={setPage} />
            </div>
          )}
        </>
      )}
    </div>
  );
}
