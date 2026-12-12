import { useEffect, useMemo, useState } from 'react';
import {
  BellRing,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Flag,
  GitMerge,
  Mail,
  Search,
  ShieldAlert,
  Trash2,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { CommandSectionHeader } from '@/components/admin/AdminCommandPrimitives';
import { useAnalysisContext } from '@/context/AnalysisContext';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { moderateCommunityReportApi } from '@/services/adminIntel.service';
import type { ReportStatus, ScamReport } from '@/types/report.types';
import { cn } from '@/lib/utils';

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

function statusBadgeVariant(status: string) {
  const s = status.toLowerCase();
  if (s.includes('resolved') || s.includes('verified')) return 'low';
  if (s.includes('reject') || s.includes('spam')) return 'high';
  return 'medium';
}

export function AdminReportsPage() {
  const { reports, updateReportStatus, deleteReport } = useAnalysisContext();

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search, 200);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(reports[0]?.id ?? null);
  const [moderatorNote, setModeratorNote] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<ScamReport | null>(null);
  const [moderating, setModerating] = useState(false);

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

  const handleModerate = async (
    reportId: string,
    action:
      | 'approve'
      | 'reject'
      | 'merge_duplicate'
      | 'flag_spam'
      | 'mark_verified'
      | 'mark_unverified'
      | 'mark_under_investigation'
      | 'publish_alert'
  ) => {
    setModerating(true);
    try {
      const res = await moderateCommunityReportApi(reportId, {
        action,
        note: moderatorNote.trim() || undefined,
      });
      const nextStatus: ReportStatus =
        res.report?.status === 'Under Review'
          ? 'Under Review'
          : res.report?.status === 'Pending'
            ? 'Pending'
            : 'Resolved';
      updateReportStatus(reportId, nextStatus);
      setModeratorNote('');
      toast.success(
        action === 'publish_alert'
          ? 'Report resolved and Safety Alert published to students.'
          : `Moderation action "${action.replace(/_/g, ' ')}" applied.`
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to apply moderation action.');
    } finally {
      setModerating(false);
    }
  };

  return (
    <DashboardLayout
      role="admin"
      title="Community Intelligence"
      subtitle="Moderate anonymized community reports, merge duplicates, verify claims, and publish student safety alerts"
    >
      <div className="space-y-6">
        <CommandSectionHeader
          eyebrow="PROTECT · ANONYMIZED MODERATION QUEUE"
          title="Community Scam Report Triage"
          description="Submitter identities remain hidden from public records. Approve, reject, merge duplicates, mark verification status, or escalate directly into a Safety Alert."
        />

        {/* Stats & Filter Row */}
        <Card className="p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search reported job title, company, or email..."
              className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-bg)] pl-9 pr-3 text-xs text-[var(--text-primary)]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(['all', 'Pending', 'Under Review', 'Resolved'] as const).map((st) => (
              <Button
                key={st}
                type="button"
                variant={statusFilter === st ? 'primary' : 'outline'}
                size="sm"
                onClick={() => {
                  setStatusFilter(st);
                  setPage(1);
                }}
              >
                {st === 'all' ? `All (${reports.length})` : st}
              </Button>
            ))}
          </div>
        </Card>

        {filtered.length === 0 ? (
          <Card className="p-12 text-center space-y-2">
            <Flag className="w-8 h-8 text-[var(--text-muted)] mx-auto" />
            <p className="text-base font-bold text-[var(--text-primary)]">
              No community reports match your filters
            </p>
            <p className="text-xs text-[var(--text-muted)]">
              Reports submitted via the student Report a Scam workflow appear here automatically.
            </p>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
            {/* List */}
            <Card className="lg:col-span-5 overflow-hidden flex flex-col">
              <div className="divide-y divide-[var(--border-subtle)]">
                {pagedReports.map((rep) => {
                  const isSelected = rep.id === activeReport?.id;
                  return (
                    <button
                      key={rep.id}
                      type="button"
                      onClick={() => setSelectedId(rep.id)}
                      className={cn(
                        'w-full p-4 text-left transition-colors cursor-pointer',
                        isSelected
                          ? 'bg-[#BE123C]/15 border-l-2 border-l-[#E11D48]'
                          : 'hover:bg-[var(--surface-subtle)]'
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-[var(--text-primary)]">
                            {rep.jobTitle}
                          </p>
                          <p className="truncate text-[11px] text-[var(--text-muted)] mt-0.5">
                            {rep.companyName || 'Company unspecified'} · Anonymized Submitter
                          </p>
                        </div>
                        <Badge variant={statusBadgeVariant(rep.status)} className="shrink-0">
                          {rep.status}
                        </Badge>
                      </div>
                      <p className="mt-2 line-clamp-2 text-xs text-[var(--text-secondary)]">
                        {rep.description}
                      </p>
                      <p className="mt-2 font-mono text-[10px] text-[var(--text-muted)]">
                        {rep.id} · {formatDate(rep.submittedAt)}
                      </p>
                    </button>
                  );
                })}
              </div>

              {totalPages > 1 && (
                <div className="flex items-center justify-between border-t border-[var(--border-subtle)] px-4 py-3 text-xs text-[var(--text-muted)]">
                  <span className="font-mono">
                    {currentPage} / {totalPages}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={currentPage <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={currentPage >= totalPages}
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>
              )}
            </Card>

            {/* Moderation Inspector */}
            {activeReport && (
              <Card className="lg:col-span-7 p-6 space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
                  <div>
                    <span className="font-mono text-[11px] font-bold text-[#FB7185]">
                      {activeReport.id} · Reporter Identity Protected
                    </span>
                    <h3 className="text-lg font-bold text-[var(--text-primary)] mt-1">
                      {activeReport.jobTitle}
                    </h3>
                    <p className="text-xs text-[var(--text-muted)]">
                      {activeReport.companyName || 'Company unspecified'}
                    </p>
                  </div>
                  <Badge variant={statusBadgeVariant(activeReport.status)}>
                    {activeReport.status}
                  </Badge>
                </div>

                <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                  {activeReport.description}
                </p>

                <div className="flex flex-wrap gap-3 text-xs text-[var(--text-muted)]">
                  {activeReport.recruiterEmail && (
                    <span className="inline-flex items-center gap-1 font-mono">
                      <Mail className="w-3.5 h-3.5 text-[#FB7185]" />
                      {activeReport.recruiterEmail}
                    </span>
                  )}
                  {safeUrl && (
                    <a
                      href={safeUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[#FB7185] hover:underline"
                    >
                      Reported Link <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>

                <div className="space-y-3 border-t border-[var(--border-subtle)] pt-4">
                  <input
                    type="text"
                    value={moderatorNote}
                    onChange={(e) => setModeratorNote(e.target.value)}
                    placeholder="Optional moderator note (logged in Audit Ledger)..."
                    className="h-9 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-bg)] px-3 text-xs text-[var(--text-primary)]"
                  />

                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="primary"
                      size="sm"
                      disabled={moderating}
                      onClick={() => void handleModerate(activeReport.id, 'approve')}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Approve / Resolve
                    </Button>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={moderating}
                      onClick={() => void handleModerate(activeReport.id, 'mark_under_investigation')}
                    >
                      <ShieldAlert className="w-3.5 h-3.5 text-[#F59E0B]" />
                      Under Investigation
                    </Button>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={moderating}
                      onClick={() => void handleModerate(activeReport.id, 'merge_duplicate')}
                    >
                      <GitMerge className="w-3.5 h-3.5" />
                      Merge Duplicate
                    </Button>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={moderating}
                      onClick={() => void handleModerate(activeReport.id, 'flag_spam')}
                    >
                      <XCircle className="w-3.5 h-3.5 text-[#FB7185]" />
                      Flag Spam / Reject
                    </Button>

                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      disabled={moderating}
                      onClick={() => void handleModerate(activeReport.id, 'publish_alert')}
                    >
                      <BellRing className="w-3.5 h-3.5 text-[#FB7185]" />
                      Publish Safety Alert
                    </Button>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setDeleteTarget(activeReport)}
                    >
                      <Trash2 className="w-3.5 h-3.5 text-[#FB7185]" />
                    </Button>
                  </div>
                </div>
              </Card>
            )}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Remove Community Report"
        description={`Delete report "${deleteTarget?.jobTitle || ''}" from the moderation queue?`}
        confirmLabel="Remove Report"
        onConfirm={() => {
          if (deleteTarget) {
            deleteReport(deleteTarget.id);
            toast.success('Report removed.');
            setDeleteTarget(null);
          }
        }}
      />
    </DashboardLayout>
  );
}
