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
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { StatCard } from '@/components/common/StatCard';
import { EmptyState } from '@/components/common/EmptyState';
import { Reveal } from '@/components/motion/MotionPrimitives';
import { LISTING_STATUSES } from '@/domain/opportunity';
import { formatDisplayDate } from '@/lib/formatters';
import { useApp } from '@/app/providers/AppProvider';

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
        <div className="border border-border rounded-lg bg-card p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-lg bg-secondary border border-[var(--brand-primary)]/35 flex items-center justify-center shrink-0">
              <Building2 className="w-6 h-6 text-[var(--brand-primary)]" />
            </div>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="font-semibold text-foreground">{user.fullName}</span>
                <span className="text-[var(--text-subtle)]">·</span>
                <span className="font-mono text-[var(--brand-primary)]">{user.email}</span>
              </div>
              <h2 className="text-lg font-display font-bold text-foreground">
                {user.companyName || user.institution || 'Company Not Set'}
              </h2>
              {user.companyWebsite && (
                <a
                  href={user.companyWebsite}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-mono text-muted-foreground hover:text-[var(--brand-primary)]"
                >
                  {user.companyWebsite} <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Button
              asChild
              className="rounded-md bg-[var(--cta-bg)] hover:bg-[var(--cta-hover)] text-[var(--cta-text)] font-semibold"
            >
              <Link to="/recruiter/submit">
                <PlusCircle className="w-4 h-4" />
                Submit Job Listing
              </Link>
            </Button>
            <Button
              asChild
              variant="outline"
              className="rounded-md border-[var(--border-strong)] bg-background hover:bg-secondary text-foreground"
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
        <Reveal className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-display font-semibold text-foreground">
                Recent Submitted Listings
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Current review status and heuristic pre-check score for your postings
              </p>
            </div>
            <Link
              to="/recruiter/listings"
              className="inline-flex items-center gap-1 text-xs font-medium text-[var(--brand-primary)] hover:text-[var(--brand-secondary)] hover:underline"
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
            <div className="border border-border rounded-lg bg-card shadow-[var(--shadow-card)] divide-y divide-border">
              {recruiterListings.slice(0, 5).map((lst) => {
                const statusTone =
                  lst.status === LISTING_STATUSES.ACTIVE
                    ? 'bg-[var(--risk-low-bg)] border-[var(--risk-low-border)] text-[var(--risk-low)]'
                    : lst.status === LISTING_STATUSES.REJECTED
                    ? 'bg-[var(--risk-high-bg)] border-[var(--risk-high-border)] text-[var(--risk-high)]'
                    : 'bg-[var(--risk-medium-bg)] border-[var(--risk-medium-border)] text-[var(--risk-medium)]';
                return (
                  <div
                    key={lst.id}
                    className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-secondary/45 transition-colors"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
                        <span className={`px-2 py-0.5 rounded border ${statusTone}`}>
                          {lst.status}
                        </span>
                        <span className="text-muted-foreground">
                          Updated {formatDisplayDate(lst.updatedAt || lst.createdAt)}
                        </span>
                      </div>
                      <h4 className="text-sm font-semibold text-foreground truncate">
                        {lst.jobTitle}
                      </h4>
                      <p className="text-xs text-muted-foreground">
                        {lst.jobType} ({lst.workMode}) · {lst.salaryAmount || 'Compensation N/A'}
                      </p>
                    </div>

                    <Button
                      asChild
                      variant="outline"
                      size="sm"
                      className="rounded-md border-[var(--border-strong)] bg-background hover:bg-secondary text-foreground shrink-0"
                    >
                      <Link to="/recruiter/listings">Edit / Details</Link>
                    </Button>
                  </div>
                );
              })}
            </div>
          )}
        </Reveal>
      </div>
    </DashboardLayout>
  );
}
