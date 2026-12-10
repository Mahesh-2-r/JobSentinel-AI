import React, { useMemo, useState } from 'react';
import { ExternalLink, Flag, Search } from 'lucide-react';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { EmptyState } from '../../components/shared/EmptyState';
import { formatDisplayDate } from '../../utils/formatters';
import { useApp } from '../../context/AppContext';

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
            <Search className="w-4 h-4 text-[#8F9FA6] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search reported company, title, or reporter..."
              className="w-full h-9 pl-9 pr-3 rounded-md bg-[#0E1318] border border-[#8F9FA6]/22 text-sm text-[#F2F6F5] placeholder:text-[#586972] focus:outline-none focus:border-[#2EF2B8]"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter scam reports by status"
            className="h-9 px-3 rounded-md bg-[#0E1318] border border-[#8F9FA6]/22 text-xs text-[#8F9FA6] focus:outline-none focus:border-[#2EF2B8] w-fit"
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
          <div className="border border-[#8F9FA6]/16 rounded-lg bg-[#0E1318] divide-y divide-[#8F9FA6]/14">
            {reports.map((rep) => {
              const validUrl = rep.jobUrl && /^https?:\/\//i.test(rep.jobUrl) ? rep.jobUrl : '';
              return (
                <div
                  key={`${rep.ownerId}-${rep.id}`}
                  className="p-5 sm:p-6 flex flex-col lg:flex-row lg:items-start justify-between gap-5"
                >
                  <div className="space-y-2 max-w-2xl">
                    <div className="flex flex-wrap items-center gap-2.5 text-[11px] font-mono">
                      <span className="text-[#FF4D6A]">{rep.id}</span>
                      <span className="text-[#586972]">·</span>
                      <span className="text-[#8F9FA6]">
                        Reporter: {rep.ownerEmail || 'Unknown'}
                      </span>
                      <span className="text-[#586972]">·</span>
                      <span className="text-[#8F9FA6]">
                        {formatDisplayDate(rep.submittedAt, true)}
                      </span>
                    </div>

                    <h3 className="text-base font-display font-semibold text-[#F2F6F5]">
                      {rep.jobTitle} — {rep.companyName}
                    </h3>

                    <p className="text-xs sm:text-sm text-[#8F9FA6] leading-relaxed">
                      {rep.description}
                    </p>

                    {(rep.recruiterName || rep.contactInfo || rep.evidenceNotes || validUrl) && (
                      <div className="pt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#8F9FA6]">
                        {rep.recruiterName && <span>Recruiter: {rep.recruiterName}</span>}
                        {rep.contactInfo && <span>Contact: {rep.contactInfo}</span>}
                        {rep.evidenceNotes && <span>Evidence: {rep.evidenceNotes}</span>}
                        {validUrl && (
                          <a
                            href={validUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[#2EF2B8] hover:underline font-mono"
                          >
                            Reported URL <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="shrink-0 flex flex-col gap-2">
                    <label className="text-[10px] font-mono uppercase tracking-wider text-[#8F9FA6]">
                      Moderation Status
                    </label>
                    <select
                      value={rep.status || 'Recorded Locally'}
                      onChange={(e) =>
                        adminUpdateReportStatus(rep.ownerId, rep.id, e.target.value)
                      }
                      aria-label={`Set status for ${rep.id}`}
                      className="h-9 px-3 rounded-md bg-[#080B0E] border border-[#8F9FA6]/25 text-xs text-[#F2F6F5] focus:outline-none focus:border-[#2EF2B8]"
                    >
                      {REPORT_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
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
