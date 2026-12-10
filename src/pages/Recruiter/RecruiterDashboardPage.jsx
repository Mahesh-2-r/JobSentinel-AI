import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock,
  ExternalLink,
  Layers,
  PlusCircle,
  Settings,
  XCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { StatCard } from '../../components/shared/StatCard';
import { EmptyState } from '../../components/shared/EmptyState';
import { LISTING_STATUSES } from '../../models/opportunity';
import { formatDisplayDate } from '../../utils/formatters';
import { useApp } from '../../context/AppContext';

export function RecruiterDashboardPage() {
  const { user, recruiterListings } = useApp();
  const navigate = useNavigate();

  const totalSubmitted = recruiterListings.length;
  const activeCount = recruiterListings.filter((l) => l.status === LISTING_STATUSES.ACTIVE).length;
  const pendingCount = recruiterListings.filter((l) => l.status === LISTING_STATUSES.PENDING).length;
  const rejectedCount = recruiterListings.filter((l) => l.status === LISTING_STATUSES.REJECTED).length;

  return (
    <DashboardLayout
      title="Recruiter Dashboard"
      subtitle="Manage submitted job opportunities, listing review statuses, and company profile"
    >
      <div className="space-y-8">
        {/* Recruiter & Company Summary Strip */}
        <div className="border border-[#8F9FA6]/16 rounded-lg bg-[#0E1318] p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-lg bg-[#141B22] border border-[#2EF2B8]/35 flex items-center justify-center shrink-0">
              <Building2 className="w-6 h-6 text-[#2EF2B8]" />
            </div>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="font-semibold text-[#F2F6F5]">{user.fullName}</span>
                <span className="text-[#586972]">·</span>
                <span className="font-mono text-[#2EF2B8]">{user.email}</span>
              </div>
              <h2 className="text-lg font-display font-bold text-[#F2F6F5]">
                {user.companyName || user.institution || 'Company Not Set'}
              </h2>
              {user.companyWebsite && (
                <a
                  href={user.companyWebsite}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-mono text-[#8F9FA6] hover:text-[#2EF2B8]"
                >
                  {user.companyWebsite} <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Button
              asChild
              className="rounded-md bg-[#C8FF3D] hover:bg-[#2EF2B8] text-[#080B0E] font-semibold"
            >
              <Link to="/recruiter/submit">
                <PlusCircle className="w-4 h-4" />
                Submit Job Listing
              </Link>
            </Button>
            <Button
              asChild
              variant="outline"
              className="rounded-md border-[#8F9FA6]/25 bg-[#080B0E] hover:bg-[#141B22] text-[#F2F6F5]"
            >
              <Link to="/recruiter/profile">
                <Settings className="w-4 h-4" />
                Company Settings
              </Link>
            </Button>
          </div>
        </div>

        {/* 4 Recruiter KPIs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <StatCard
            title="Total Submitted Jobs"
            value={totalSubmitted}
            subtitle="All listings in your account"
            icon={Layers}
            tone="mint"
            onClick={() => navigate('/recruiter/listings')}
          />
          <StatCard
            title="Active Listings"
            value={activeCount}
            subtitle="Approved for display"
            icon={CheckCircle2}
            tone="emerald"
            onClick={() => navigate('/recruiter/listings')}
          />
          <StatCard
            title="Pending Listings"
            value={pendingCount}
            subtitle="Awaiting admin moderation"
            icon={Clock}
            tone="amber"
            onClick={() => navigate('/recruiter/listings')}
          />
          <StatCard
            title="Rejected Listings"
            value={rejectedCount}
            subtitle="Requires edits & resubmission"
            icon={XCircle}
            tone="red"
            onClick={() => navigate('/recruiter/listings')}
          />
        </div>

        {/* Recent Submitted Job Listings */}
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-display font-semibold text-[#F2F6F5]">
                Recent Submitted Listings
              </h3>
              <p className="text-xs text-[#8F9FA6] mt-0.5">
                Current review status and heuristic pre-check score for your postings
              </p>
            </div>
            <Link
              to="/recruiter/listings"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#2EF2B8] hover:text-[#C8FF3D] hover:underline"
            >
              Manage All Listings <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {recruiterListings.length === 0 ? (
            <EmptyState
              icon={PlusCircle}
              title="No job listings submitted yet"
              description="Submit your first job or internship opportunity for administrator review."
              actionLabel="Submit Job Listing"
              onAction={() => navigate('/recruiter/submit')}
            />
          ) : (
            <div className="border border-[#8F9FA6]/16 rounded-lg bg-[#0E1318] divide-y divide-[#8F9FA6]/14">
              {recruiterListings.slice(0, 5).map((lst) => {
                const statusTone =
                  lst.status === LISTING_STATUSES.ACTIVE
                    ? 'bg-[#2EF2B8]/12 border-[#2EF2B8]/35 text-[#2EF2B8]'
                    : lst.status === LISTING_STATUSES.REJECTED
                    ? 'bg-[#FF4D6A]/12 border-[#FF4D6A]/35 text-[#FF4D6A]'
                    : 'bg-[#F5A623]/12 border-[#F5A623]/35 text-[#F5A623]';
                return (
                  <div
                    key={lst.id}
                    className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
                        <span className={`px-2 py-0.5 rounded border ${statusTone}`}>
                          {lst.status}
                        </span>
                        <span className="text-[#8F9FA6]">
                          Updated {formatDisplayDate(lst.updatedAt || lst.createdAt)}
                        </span>
                      </div>
                      <h4 className="text-sm font-semibold text-[#F2F6F5] truncate">
                        {lst.jobTitle}
                      </h4>
                      <p className="text-xs text-[#8F9FA6]">
                        {lst.jobType} ({lst.workMode}) · {lst.salaryAmount || 'Compensation N/A'}
                      </p>
                    </div>

                    <Button
                      asChild
                      variant="outline"
                      size="sm"
                      className="rounded-md border-[#8F9FA6]/25 bg-[#080B0E] hover:bg-[#141B22] text-[#F2F6F5] shrink-0"
                    >
                      <Link to="/recruiter/listings">Edit / Details</Link>
                    </Button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
