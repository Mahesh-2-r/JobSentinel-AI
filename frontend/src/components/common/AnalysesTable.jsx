import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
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
            <Search className="w-4 h-4 text-[#8F9FA6] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search job title or company..."
              className="w-full h-9 pl-9 pr-3 rounded-md bg-[#080B0E] border border-[#8F9FA6]/22 text-sm text-[#F2F6F5] placeholder:text-[#586972] focus:outline-none focus:border-[#2EF2B8] transition-colors"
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
              className="h-9 px-3 rounded-md bg-[#080B0E] border border-[#8F9FA6]/22 text-xs text-[#8F9FA6] focus:outline-none focus:border-[#2EF2B8]"
            >
              <option value="all">All Risk Levels</option>
              <option value="high">High Risk (61–100)</option>
              <option value="medium">Medium Risk (31–60)</option>
              <option value="low">Low Risk (0–30)</option>
            </select>

            <div className="relative flex items-center">
              <ArrowUpDown className="w-3.5 h-3.5 text-[#8F9FA6] absolute left-2.5 pointer-events-none" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                aria-label="Sort analyses"
                className="h-9 pl-8 pr-3 rounded-md bg-[#080B0E] border border-[#8F9FA6]/22 text-xs text-[#8F9FA6] focus:outline-none focus:border-[#2EF2B8]"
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
          <div className="rounded-lg border border-[#8F9FA6]/16 bg-[#0E1318] overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="border-[#8F9FA6]/14 hover:bg-transparent bg-[#141B22]">
                  <TableHead className="text-[11px] font-mono font-semibold uppercase tracking-wider text-[#8F9FA6]">
                    Job Title
                  </TableHead>
                  <TableHead className="text-[11px] font-mono font-semibold uppercase tracking-wider text-[#8F9FA6]">
                    Company
                  </TableHead>
                  <TableHead className="text-[11px] font-mono font-semibold uppercase tracking-wider text-[#8F9FA6] hidden md:table-cell">
                    Date
                  </TableHead>
                  <TableHead className="text-[11px] font-mono font-semibold uppercase tracking-wider text-[#8F9FA6]">
                    Risk Score
                  </TableHead>
                  <TableHead className="text-[11px] font-mono font-semibold uppercase tracking-wider text-[#8F9FA6]">
                    Risk Level
                  </TableHead>
                  <TableHead className="text-[11px] font-mono font-semibold uppercase tracking-wider text-[#8F9FA6] text-right">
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
                      className="border-[#8F9FA6]/12 hover:bg-[#141B22]/75 transition-colors"
                    >
                      <TableCell className="py-3.5">
                        <Link
                          to={`/results/${item.id}`}
                          className="font-medium text-[#F2F6F5] hover:text-[#2EF2B8] transition-colors block truncate max-w-[240px]"
                        >
                          {item.input.jobTitle}
                        </Link>
                        <span className="text-[11px] text-[#8F9FA6]">
                          {item.input.jobType} • {item.input.workMode}
                        </span>
                      </TableCell>
                      <TableCell className="text-[#8F9FA6]">{item.input.companyName}</TableCell>
                      <TableCell className="text-xs text-[#8F9FA6] hidden md:table-cell whitespace-nowrap">
                        {formatDisplayDate(item.analyzedAt)}
                      </TableCell>
                      <TableCell className="font-mono">
                        <span className="font-semibold text-[#F2F6F5]">{item.riskScore}</span>
                        <span className="text-xs text-[#8F9FA6]">/100</span>
                      </TableCell>
                      <TableCell>
                        <RiskBadge score={item.riskScore} level={item.riskLevel} />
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
                                  ? 'bg-[#2EF2B8]/14 border-[#2EF2B8]/40 text-[#2EF2B8]'
                                  : 'border-transparent text-[#8F9FA6] hover:text-[#F2F6F5] hover:bg-[#1A232C]'
                              }`}
                            >
                              <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
                            </button>
                          )}
                          <Link
                            to={`/results/${item.id}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium bg-[#141B22] hover:bg-[#1A232C] text-[#F2F6F5] hover:text-[#2EF2B8] border border-[#8F9FA6]/20 hover:border-[#2EF2B8]/40 transition-colors"
                          >
                            <span>View Report</span>
                            <ExternalLink className="w-3 h-3" />
                          </Link>
                          {onDeleteRequest && (
                            <button
                              type="button"
                              onClick={() => onDeleteRequest(item)}
                              title="Delete analysis"
                              className="p-1.5 rounded-md text-[#8F9FA6] hover:text-[#FF4D6A] hover:bg-[#FF4D6A]/12 transition-colors"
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
          </div>

          {totalPages > 1 && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-1">
              <p className="text-xs text-[#8F9FA6]">
                Page <span className="text-[#F2F6F5] font-mono">{page}</span> of{' '}
                <span className="text-[#F2F6F5] font-mono">{totalPages}</span> ({filtered.length}{' '}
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
