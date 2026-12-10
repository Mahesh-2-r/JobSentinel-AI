import React, { useMemo, useState } from 'react';
import { CheckCircle2, ClipboardList, Clock, Search, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { RiskBadge } from '../../components/shared/RiskBadge';
import { EmptyState } from '../../components/shared/EmptyState';
import { LISTING_STATUSES } from '../../models/opportunity';
import { formatDisplayDate } from '../../utils/formatters';
import { useApp } from '../../context/AppContext';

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
            <Search className="w-4 h-4 text-[#8F9FA6] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search listing title, company, or recruiter..."
              className="w-full h-9 pl-9 pr-3 rounded-md bg-[#0E1318] border border-[#8F9FA6]/22 text-sm text-[#F2F6F5] placeholder:text-[#586972] focus:outline-none focus:border-[#2EF2B8]"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter listings by status"
            className="h-9 px-3 rounded-md bg-[#0E1318] border border-[#8F9FA6]/22 text-xs text-[#8F9FA6] focus:outline-none focus:border-[#2EF2B8] w-fit"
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
          <div className="border border-[#8F9FA6]/16 rounded-lg bg-[#0E1318] divide-y divide-[#8F9FA6]/14">
            {listings.map((lst) => {
              const statusTone =
                lst.status === LISTING_STATUSES.ACTIVE
                  ? 'bg-[#2EF2B8]/12 border-[#2EF2B8]/35 text-[#2EF2B8]'
                  : lst.status === LISTING_STATUSES.REJECTED
                  ? 'bg-[#FF4D6A]/12 border-[#FF4D6A]/35 text-[#FF4D6A]'
                  : 'bg-[#F5A623]/12 border-[#F5A623]/35 text-[#F5A623]';

              return (
                <div
                  key={lst.id}
                  className="p-5 sm:p-6 flex flex-col lg:flex-row lg:items-start justify-between gap-5"
                >
                  <div className="space-y-2 max-w-2xl">
                    <div className="flex flex-wrap items-center gap-2.5 text-[11px] font-mono">
                      <span className={`px-2 py-0.5 rounded border ${statusTone}`}>
                        {lst.status}
                      </span>
                      <RiskBadge score={lst.heuristicRiskScore || 0} />
                      <span className="text-[#8F9FA6]">
                        Submitted {formatDisplayDate(lst.createdAt)}
                      </span>
                    </div>

                    <h3 className="text-base font-display font-semibold text-[#F2F6F5]">
                      {lst.jobTitle} — {lst.companyName}
                    </h3>
                    <p className="text-xs text-[#8F9FA6]">
                      Recruiter: {lst.recruiterName} ({lst.recruiterEmail}) · {lst.jobType} (
                      {lst.workMode}) · {lst.salaryAmount || 'Compensation N/A'}
                    </p>
                    <p className="text-xs text-[#8F9FA6] leading-relaxed">{lst.jobDescription}</p>
                    {lst.moderationNote && (
                      <p className="text-[11px] font-mono text-[#586972]">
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
                      className="rounded-md border-[#2EF2B8]/35 bg-[#2EF2B8]/10 hover:bg-[#2EF2B8]/20 text-[#2EF2B8]"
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
                      className="rounded-md border-[#F5A623]/35 bg-[#F5A623]/10 hover:bg-[#F5A623]/20 text-[#F5A623]"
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
                      className="rounded-md border-[#FF4D6A]/35 bg-[#FF4D6A]/10 hover:bg-[#FF4D6A]/20 text-[#FF4D6A]"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      Reject
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
