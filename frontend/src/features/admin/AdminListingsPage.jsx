import React, { useMemo, useState } from 'react';
import { CheckCircle2, ClipboardList, Clock, Search, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { RiskBadge } from '@/components/common/RiskBadge';
import { EmptyState } from '@/components/common/EmptyState';
import { StaggerGroup, StaggerItem } from '@/components/motion/MotionPrimitives';
import { LISTING_STATUSES } from '@/domain/opportunity';
import { formatDisplayDate } from '@/lib/formatters';
import { useApp } from '@/app/providers/AppProvider';

export function AdminListingsPage() {
  const { adminOverview, adminModerateListing } = useApp();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const listings = useMemo(() => {
    if (!adminOverview?.listings) return [];
    const q = search.trim().toLowerCase();
    return adminOverview.listings.filter((lst) => {
      const matchesSearch =
        !q ||
        lst.jobTitle.toLowerCase().includes(q) ||
        lst.companyName.toLowerCase().includes(q) ||
        lst.recruiterEmail.toLowerCase().includes(q);
      const matchesStatus = statusFilter === 'all' || lst.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [adminOverview, search, statusFilter]);

  if (!adminOverview) return null;

  return (
    <DashboardLayout
      title="Job Listing Monitoring"
      subtitle="Inspect recruiter-submitted job postings and manage moderation status"
    >
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search listing title, company, or recruiter..."
              className="w-full h-9 pl-9 pr-3 rounded-md bg-card border border-[var(--border-strong)] text-sm text-foreground placeholder:text-[var(--text-subtle)] focus:outline-none focus:border-[var(--brand-primary)]"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter listings by status"
            className="h-9 px-3 rounded-md bg-card border border-[var(--border-strong)] text-xs text-muted-foreground focus:outline-none focus:border-[var(--brand-primary)] w-fit"
          >
            <option value="all">All Statuses ({adminOverview.listings.length})</option>
            <option value={LISTING_STATUSES.PENDING}>Pending Review</option>
            <option value={LISTING_STATUSES.ACTIVE}>Active</option>
            <option value={LISTING_STATUSES.REJECTED}>Rejected</option>
          </select>
        </div>

        {listings.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title="No job listings found"
            description="Recruiter-submitted job postings will appear here for administrative monitoring."
          />
        ) : (
          <StaggerGroup className="border border-border rounded-lg bg-card shadow-[var(--shadow-card)] divide-y divide-border">
            {listings.map((lst) => {
              const statusTone =
                lst.status === LISTING_STATUSES.ACTIVE
                  ? 'bg-[var(--risk-low-bg)] border-[var(--risk-low-border)] text-[var(--risk-low)]'
                  : lst.status === LISTING_STATUSES.REJECTED
                  ? 'bg-[var(--risk-high-bg)] border-[var(--risk-high-border)] text-[var(--risk-high)]'
                  : 'bg-[var(--risk-medium-bg)] border-[var(--risk-medium-border)] text-[var(--risk-medium)]';

              return (
                <StaggerItem
                  key={lst.id}
                  className="p-5 sm:p-6 flex flex-col lg:flex-row lg:items-start justify-between gap-5 hover:bg-secondary/45 transition-colors"
                >
                  <div className="space-y-2 max-w-2xl">
                    <div className="flex flex-wrap items-center gap-2.5 text-[11px] font-mono">
                      <span className={`px-2 py-0.5 rounded border ${statusTone}`}>
                        {lst.status}
                      </span>
                      <RiskBadge score={lst.heuristicRiskScore || 0} />
                      <span className="text-muted-foreground">
                        Submitted {formatDisplayDate(lst.createdAt)}
                      </span>
                    </div>

                    <h3 className="text-base font-display font-semibold text-foreground">
                      {lst.jobTitle} — {lst.companyName}
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      Recruiter: {lst.recruiterName} ({lst.recruiterEmail}) · {lst.jobType} (
                      {lst.workMode}) · {lst.salaryAmount || 'Compensation N/A'}
                    </p>
                    <p className="text-xs text-muted-foreground leading-relaxed">{lst.jobDescription}</p>
                    {lst.moderationNote && (
                      <p className="text-[11px] font-mono text-[var(--text-subtle)]">
                        Note: {lst.moderationNote}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        adminModerateListing(
                          lst.id,
                          LISTING_STATUSES.ACTIVE,
                          'Approved by Administrator review (internal moderation only).'
                        )
                      }
                      className="rounded-md border-[var(--brand-primary)]/35 bg-[var(--brand-primary)]/10 hover:bg-[var(--brand-primary)]/20 text-[var(--brand-primary)]"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Approve Active
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        adminModerateListing(
                          lst.id,
                          LISTING_STATUSES.PENDING,
                          'Returned to pending review queue.'
                        )
                      }
                      className="rounded-md border-[var(--risk-medium-border)] bg-[var(--risk-medium-bg)] hover:bg-[var(--risk-medium)]/20 text-[var(--risk-medium)]"
                    >
                      <Clock className="w-3.5 h-3.5" />
                      Pending
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        adminModerateListing(
                          lst.id,
                          LISTING_STATUSES.REJECTED,
                          'Rejected by administrator during policy monitoring.'
                        )
                      }
                      className="rounded-md border-[var(--risk-high-border)] bg-[var(--risk-high-bg)] hover:bg-[var(--risk-high)]/20 text-[var(--risk-high)]"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      Reject
                    </Button>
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
