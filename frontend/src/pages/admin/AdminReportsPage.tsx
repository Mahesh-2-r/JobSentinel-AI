import { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  Flag,
  Mail,
  Paperclip,
  Search,
  Trash2,
  User,
} from 'lucide-react';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { useAnalysisContext } from '@/context/AnalysisContext';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import type { ReportStatus, ScamReport } from '@/types/report.types';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

type StatusFilter = 'all' | ReportStatus;
const ADMIN_REPORTS_PAGE_SIZE = 6;

function formatDate(iso: string): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;
  return dt.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getSafeHref(rawUrl?: string): string | null {
  const trimmed = rawUrl?.trim();
  if (!trimmed) return null;
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? parsed.toString() : null;
  } catch {
    return null;
  }
}

function statusBadgeVariant(status: ReportStatus) {
  if (status === 'Resolved') return 'low';
  if (status === 'Under Review') return 'primary';
  return 'medium';
}

export function AdminReportsPage() {
  const { reports, updateReportStatus, deleteReport } = useAnalysisContext();

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search, 200);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(reports[0]?.id ?? null);
  const [statusFeedback, setStatusFeedback] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<ScamReport | null>(null);

  const filtered = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    return reports.filter((r) => {
      const matchesSearch =
        !q ||
        r.jobTitle.toLowerCase().includes(q) ||
        r.companyName.toLowerCase().includes(q) ||
        (r.recruiterEmail || '').toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q);
      const matchesStatus = statusFilter === 'all' || r.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [reports, debouncedSearch, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / ADMIN_REPORTS_PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pagedReports = useMemo(
    () =>
      filtered.slice(
        (currentPage - 1) * ADMIN_REPORTS_PAGE_SIZE,
        currentPage * ADMIN_REPORTS_PAGE_SIZE
      ),
    [filtered, currentPage]
  );

  useEffect(() => {
    if (pagedReports.length === 0) {
      setSelectedId(null);
      return;
    }
    if (!selectedId || !pagedReports.some((r) => r.id === selectedId)) {
      setSelectedId(pagedReports[0].id);
    }
  }, [pagedReports, selectedId]);

  const activeReport = pagedReports.find((r) => r.id === selectedId) ?? null;
  const safeUrl = getSafeHref(activeReport?.jobUrl);

  const handleStatusChange = (reportId: string, nextStatus: ReportStatus) => {
    updateReportStatus(reportId, nextStatus);
    const msg = `Updated report ${reportId} status to "${nextStatus}" (mock moderation).`;
    setStatusFeedback(msg);
    toast.success(msg);
  };

  return (
    <DashboardLayout
      role="admin"
      title="Scam Reports Moderation"
      subtitle="Inspect user-submitted fraud reports and update review statuses"
    >
      <div className="space-y-6">
        {/* Filter Controls */}
        <Card className="p-4 sm:p-5">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search reports by job title, company, email, or details..."
                className="min-h-11 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--surface-card)] pl-9 pr-3.5 text-base sm:text-sm text-[var(--text-primary)] placeholder:text-[var(--cool-gray)] focus:border-[var(--emerald)] focus:outline-none focus:ring-2 focus:ring-[var(--emerald)]/22"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {(['all', 'Pending', 'Under Review', 'Resolved'] as StatusFilter[]).map((tab) => {
                const active = statusFilter === tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => {
                      setStatusFilter(tab);
                      setPage(1);
                    }}
                    className={cn(
                      'min-h-11 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer',
                      active
                        ? 'border-[var(--emerald)] bg-[var(--emerald)] text-white shadow-[0_2px_8px_rgba(31,122,99,0.28)]'
                        : 'border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                    )}
                  >
                    {tab === 'all' ? `All (${reports.length})` : tab}
                  </button>
                );
              })}
            </div>
          </div>
        </Card>

        {statusFeedback && (
          <div className="flex items-center gap-2 rounded-xl border border-[#ABEFC6] bg-[#ECFDF3] px-4 py-2.5 text-xs font-medium text-[#065F46]">
            <CheckCircle2 className="w-4 h-4 text-[#16A36A] shrink-0" />
            <span>{statusFeedback}</span>
          </div>
        )}

        {/* Master-Detail List & Inspector */}
        {filtered.length === 0 ? (
          <Card className="p-12 text-center space-y-2">
            <Flag className="w-8 h-8 text-[#64748B] mx-auto" />
            <p className="text-base font-bold text-[#101B36]">No scam reports match your filters</p>
            <p className="text-sm text-[#64748B]">
              Try clearing your search query or switching the status filter.
            </p>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
            {/* Paginated Report List */}
            <Card className="lg:col-span-5 overflow-hidden flex flex-col">
              <div className="divide-y divide-[#E2E8F0]">
                {pagedReports.map((rep) => {
                  const isSelected = rep.id === activeReport?.id;
                  return (
                    <button
                      key={rep.id}
                      type="button"
                      onClick={() => {
                        setSelectedId(rep.id);
                        setStatusFeedback('');
                      }}
                      className={cn(
                        'w-full p-4 text-left transition-colors cursor-pointer',
                        isSelected ? 'bg-[var(--emerald-soft)] border-l-2 border-l-[var(--emerald)]' : 'bg-[var(--surface-card)] hover:bg-[var(--surface-subtle)]'
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-[#101B36]">{rep.jobTitle}</p>
                          <p className="truncate text-xs text-[#64748B] mt-0.5">{rep.companyName}</p>
                        </div>
                        <Badge variant={statusBadgeVariant(rep.status)} className="shrink-0">
                          {rep.status}
                        </Badge>
                      </div>
                      <p className="mt-2 line-clamp-2 text-xs text-[#475569]">{rep.description}</p>
                      <p className="mt-2 font-mono text-[10px] text-[#64748B]">
                        {rep.id} · {formatDate(rep.submittedAt)}
                      </p>
                    </button>
                  );
                })}
              </div>

              {totalPages > 1 && (
                <div className="flex items-center justify-between border-t border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-xs text-[#64748B]">
                  <span className="font-mono">
                    {currentPage} / {totalPages} ({filtered.length} total)
                  </span>
                  <div className="flex items-center gap-1.5">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      disabled={currentPage <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                      Prev
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      disabled={currentPage >= totalPages}
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    >
                      Next
                      <ChevronRight className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>
              )}
            </Card>

            {/* Report Details Inspector */}
            {activeReport && (
              <Card className="lg:col-span-7 p-6 space-y-6">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E2E8F0] pb-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Badge variant={statusBadgeVariant(activeReport.status)}>
                        {activeReport.status}
                      </Badge>
                      <span className="font-mono text-xs text-[#64748B]">{activeReport.id}</span>
                    </div>
                    <h2 className="text-xl font-extrabold text-[#101B36]">
                      {activeReport.jobTitle}
                    </h2>
                    <p className="text-sm font-medium text-[#475569]">
                      {activeReport.companyName}
                    </p>
                  </div>

                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setDeleteTarget(activeReport)}
                    className="text-[#E5484D] hover:bg-[#FEF3F2]"
                  >
                    <Trash2 className="w-4 h-4" />
                    Delete
                  </Button>
                </div>

                {/* Metadata Grid */}
                <dl className="grid grid-cols-1 gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-bg)] p-4 text-xs sm:grid-cols-2">
                  <div>
                    <dt className="inline-flex items-center gap-1 text-[#64748B]">
                      <Building2 className="w-3.5 h-3.5" /> Company
                    </dt>
                    <dd className="mt-0.5 font-semibold text-[#101B36]">
                      {activeReport.companyName}
                    </dd>
                  </div>
                  <div>
                    <dt className="inline-flex items-center gap-1 text-[#64748B]">
                      <User className="w-3.5 h-3.5" /> Recruiter Name
                    </dt>
                    <dd className="mt-0.5 font-semibold text-[#101B36]">
                      {activeReport.recruiterName || 'Not specified'}
                    </dd>
                  </div>
                  <div>
                    <dt className="inline-flex items-center gap-1 text-[#64748B]">
                      <Mail className="w-3.5 h-3.5" /> Recruiter Email
                    </dt>
                    <dd className="mt-0.5 font-mono text-[#101B36] break-all">
                      {activeReport.recruiterEmail || 'Not specified'}
                    </dd>
                  </div>
                  <div>
                    <dt className="inline-flex items-center gap-1 text-[#64748B]">
                      <Calendar className="w-3.5 h-3.5" /> Submitted At
                    </dt>
                    <dd className="mt-0.5 font-mono text-[#101B36]">
                      {formatDate(activeReport.submittedAt)}
                    </dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="inline-flex items-center gap-1 text-[#64748B]">
                      <ExternalLink className="w-3.5 h-3.5" /> Reported Job URL
                    </dt>
                    <dd className="mt-0.5">
                      {safeUrl ? (
                        <a
                          href={safeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-mono text-[var(--emerald)] dark:text-[#66D1B6] hover:underline break-all"
                        >
                          {safeUrl}
                          <ExternalLink className="w-3 h-3 shrink-0" />
                        </a>
                      ) : (
                        <span className="text-[#64748B]">Not provided</span>
                      )}
                    </dd>
                  </div>
                </dl>

                {/* Suspicious Activity Details */}
                <div className="space-y-2">
                  <h3 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                    Suspicious Activity Description
                  </h3>
                  <p className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-bg)] p-4 text-sm leading-relaxed text-[var(--text-primary)]">
                    {activeReport.description}
                  </p>
                </div>

                {activeReport.evidenceFileName && (
                  <div className="flex items-center gap-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-xs">
                    <Paperclip className="w-4 h-4 text-[var(--emerald)] dark:text-[#66D1B6] shrink-0" />
                    <span className="font-medium text-[#101B36]">
                      Attached evidence (metadata): {activeReport.evidenceFileName}
                    </span>
                  </div>
                )}

                {/* Mock Status Transition Controls */}
                <div className="border-t border-[#E2E8F0] pt-4 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#101B36]">
                    <Clock className="w-4 h-4 text-[var(--emerald)] dark:text-[#66D1B6]" />
                    <span>Update Moderation Status (Mock State)</span>
                  </div>
                  <div className="flex flex-wrap gap-2.5">
                    {(['Pending', 'Under Review', 'Resolved'] as ReportStatus[]).map((st) => {
                      const isCurrent = activeReport.status === st;
                      return (
                        <Button
                          key={st}
                          type="button"
                          size="sm"
                          variant={isCurrent ? 'primary' : 'secondary'}
                          disabled={isCurrent}
                          onClick={() => handleStatusChange(activeReport.id, st)}
                        >
                          {isCurrent ? `Current: ${st}` : `Mark ${st}`}
                        </Button>
                      );
                    })}
                  </div>
                </div>
              </Card>
            )}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Scam Report"
        description={
          deleteTarget
            ? `Are you sure you want to remove report "${deleteTarget.jobTitle}" (${deleteTarget.companyName})?`
            : ''
        }
        onConfirm={() => {
          if (deleteTarget) {
            deleteReport(deleteTarget.id);
            setStatusFeedback('Report removed from moderation queue.');
            toast.success('Report removed from moderation queue.');
          }
        }}
      />
    </DashboardLayout>
  );
}
