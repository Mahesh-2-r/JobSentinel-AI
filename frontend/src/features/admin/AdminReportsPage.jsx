import React, { useMemo, useState } from 'react';
import { ExternalLink, Flag, Search } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { EmptyState } from '@/components/common/EmptyState';
import { StaggerGroup, StaggerItem } from '@/components/motion/MotionPrimitives';
import { formatDisplayDate } from '@/lib/formatters';
import { useApp } from '@/app/providers/AppProvider';

const REPORT_STATUSES = ['Recorded Locally', 'Under Review', 'Action Taken', 'Dismissed'];

export function AdminReportsPage() {
  const { adminOverview, adminUpdateReportStatus } = useApp();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const reports = useMemo(() => {
    if (!adminOverview?.reports) return [];
    const q = search.trim().toLowerCase();
    return adminOverview.reports.filter((rep) => {
      const matchesSearch =
        !q ||
        rep.companyName.toLowerCase().includes(q) ||
        rep.jobTitle.toLowerCase().includes(q) ||
        (rep.ownerEmail || '').toLowerCase().includes(q);
      const matchesStatus = statusFilter === 'all' || rep.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [adminOverview, search, statusFilter]);

  if (!adminOverview) return null;

  return (
    <DashboardLayout
      title="Scam Report Management"
      subtitle="Review and moderate suspicious recruitment reports submitted across user accounts"
    >
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search reported company, title, or reporter..."
              className="w-full h-9 pl-9 pr-3 rounded-md bg-card border border-[var(--border-strong)] text-sm text-foreground placeholder:text-[var(--text-subtle)] focus:outline-none focus:border-[var(--brand-primary)]"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter scam reports by status"
            className="h-9 px-3 rounded-md bg-card border border-[var(--border-strong)] text-xs text-muted-foreground focus:outline-none focus:border-[var(--brand-primary)] w-fit"
          >
            <option value="all">All Statuses ({adminOverview.reports.length})</option>
            {REPORT_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>

        {reports.length === 0 ? (
          <EmptyState
            icon={Flag}
            title="No scam reports matching criteria"
            description="When students or job seekers submit incident reports via Report a Scam, they appear here for administrator review."
          />
        ) : (
          <StaggerGroup className="border border-border rounded-lg bg-card shadow-[var(--shadow-card)] divide-y divide-border">
            {reports.map((rep) => {
              const validUrl = rep.jobUrl && /^https?:\/\//i.test(rep.jobUrl) ? rep.jobUrl : '';
              return (
                <StaggerItem
                  key={`${rep.ownerId}-${rep.id}`}
                  className="p-5 sm:p-6 flex flex-col lg:flex-row lg:items-start justify-between gap-5 hover:bg-secondary/45 transition-colors"
                >
                  <div className="space-y-2 max-w-2xl">
                    <div className="flex flex-wrap items-center gap-2.5 text-[11px] font-mono">
                      <span className="text-[var(--risk-high)]">{rep.id}</span>
                      <span className="text-[var(--text-subtle)]">·</span>
                      <span className="text-muted-foreground">
                        Reporter: {rep.ownerEmail || 'Unknown'}
                      </span>
                      <span className="text-[var(--text-subtle)]">·</span>
                      <span className="text-muted-foreground">
                        {formatDisplayDate(rep.submittedAt, true)}
                      </span>
                    </div>

                    <h3 className="text-base font-display font-semibold text-foreground">
                      {rep.jobTitle} — {rep.companyName}
                    </h3>

                    <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                      {rep.description}
                    </p>

                    {(rep.recruiterName || rep.contactInfo || rep.evidenceNotes || validUrl) && (
                      <div className="pt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                        {rep.recruiterName && <span>Recruiter: {rep.recruiterName}</span>}
                        {rep.contactInfo && <span>Contact: {rep.contactInfo}</span>}
                        {rep.evidenceNotes && <span>Evidence: {rep.evidenceNotes}</span>}
                        {validUrl && (
                          <a
                            href={validUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[var(--brand-primary)] hover:underline font-mono"
                          >
                            Reported URL <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="shrink-0 flex flex-col gap-2">
                    <label className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
                      Moderation Status
                    </label>
                    <select
                      value={rep.status || 'Recorded Locally'}
                      onChange={(e) =>
                        adminUpdateReportStatus(rep.ownerId, rep.id, e.target.value)
                      }
                      aria-label={`Set status for ${rep.id}`}
                      className="h-9 px-3 rounded-md bg-background border border-[var(--border-strong)] text-xs text-foreground focus:outline-none focus:border-[var(--brand-primary)]"
                    >
                      {REPORT_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>
                </StaggerItem>
              );
            })}
          </StaggerGroup>
        )}
      </div>
    </DashboardLayout>
  );
}
