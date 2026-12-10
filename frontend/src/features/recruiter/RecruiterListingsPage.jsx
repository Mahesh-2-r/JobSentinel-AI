import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ClipboardList, Edit3, ExternalLink, PlusCircle, Search, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { FormInput, FormSelect, FormTextarea } from '@/components/common/FormControls';
import { EmptyState } from '@/components/common/EmptyState';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { StaggerGroup, StaggerItem } from '@/components/motion/MotionPrimitives';
import { JOB_TYPES, LISTING_STATUSES, WORK_MODES } from '@/domain/opportunity';
import { formatDisplayDate } from '@/lib/formatters';
import { useApp } from '@/app/providers/AppProvider';

export function RecruiterListingsPage() {
  const { recruiterListings, updateRecruiterListing, deleteRecruiterListing } = useApp();
  const navigate = useNavigate();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [editTarget, setEditTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return recruiterListings.filter((lst) => {
      const matchesSearch =
        !q ||
        lst.jobTitle.toLowerCase().includes(q) ||
        lst.companyName.toLowerCase().includes(q);
      const matchesStatus = statusFilter === 'all' || lst.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [recruiterListings, search, statusFilter]);

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editTarget || !editTarget.jobTitle.trim() || editTarget.jobDescription.trim().length < 25) {
      toast.error('Job title and description (min 25 chars) are required.');
      return;
    }
    try {
      await updateRecruiterListing(editTarget.id, {
        jobTitle: editTarget.jobTitle.trim(),
        jobType: editTarget.jobType,
        workMode: editTarget.workMode,
        jobLocation: editTarget.jobLocation,
        salaryAmount: editTarget.salaryAmount,
        applicationUrl: editTarget.applicationUrl,
        jobDescription: editTarget.jobDescription.trim(),
      });
      toast.success('Job listing updated and queued for review.');
      setEditTarget(null);
    } catch (err) {
      toast.error(err.message || 'Unable to update listing.');
    }
  };

  return (
    <DashboardLayout
      title="Manage Job Listings"
      subtitle="View listing moderation status, edit opportunity details, or withdraw postings"
    >
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-border">
          <div className="flex flex-wrap items-center gap-3 flex-1">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search your job listings..."
                className="w-full h-9 pl-9 pr-3 rounded-md bg-card border border-[var(--border-strong)] text-sm text-foreground placeholder:text-[var(--text-subtle)] focus:outline-none focus:border-[var(--brand-primary)]"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter your listings by status"
              className="h-9 px-3 rounded-md bg-card border border-[var(--border-strong)] text-xs text-muted-foreground focus:outline-none focus:border-[var(--brand-primary)]"
            >
              <option value="all">All Statuses ({recruiterListings.length})</option>
              <option value={LISTING_STATUSES.ACTIVE}>Active</option>
              <option value={LISTING_STATUSES.PENDING}>Pending Review</option>
              <option value={LISTING_STATUSES.REJECTED}>Rejected</option>
            </select>
          </div>

          <Button
            asChild
            size="sm"
            className="rounded-md bg-[var(--cta-bg)] hover:bg-[var(--cta-hover)] text-[var(--cta-text)] font-semibold shrink-0"
          >
            <Link to="/recruiter/submit">
              <PlusCircle className="w-4 h-4" />
              Submit Job Listing
            </Link>
          </Button>
        </div>

        {recruiterListings.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title="No job listings yet"
            description="Create a job posting from Submit Job Listing to track its status here."
            actionLabel="Submit Job Listing"
            onAction={() => navigate('/recruiter/submit')}
          />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={Search}
            title="No matching job listings"
            description="Adjust your search query or status filter."
            actionLabel="Reset Filters"
            onAction={() => {
              setSearch('');
              setStatusFilter('all');
            }}
          />
        ) : (
          <StaggerGroup className="border border-border rounded-lg bg-card shadow-[var(--shadow-card)] divide-y divide-border">
            {filtered.map((lst) => {
              const statusTone =
                lst.status === LISTING_STATUSES.ACTIVE
                  ? 'bg-[var(--risk-low-bg)] border-[var(--risk-low-border)] text-[var(--risk-low)]'
                  : lst.status === LISTING_STATUSES.REJECTED
                  ? 'bg-[var(--risk-high-bg)] border-[var(--risk-high-border)] text-[var(--risk-high)]'
                  : 'bg-[var(--risk-medium-bg)] border-[var(--risk-medium-border)] text-[var(--risk-medium)]';
              const validUrl =
                lst.applicationUrl && /^https?:\/\//i.test(lst.applicationUrl)
                  ? lst.applicationUrl
                  : '';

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
                      <span className="text-muted-foreground">{lst.id}</span>
                      <span className="text-[var(--text-subtle)]">·</span>
                      <span className="text-muted-foreground">
                        Updated {formatDisplayDate(lst.updatedAt || lst.createdAt, true)}
                      </span>
                    </div>

                    <h3 className="text-base font-display font-semibold text-foreground">
                      {lst.jobTitle}
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      {lst.companyName} · {lst.jobType} ({lst.workMode}) ·{' '}
                      {lst.jobLocation || 'Location N/A'} ·{' '}
                      {lst.salaryAmount || 'Compensation N/A'}
                    </p>
                    <p className="text-xs text-muted-foreground leading-relaxed">{lst.jobDescription}</p>
                    {lst.moderationNote && (
                      <p className="text-[11px] font-mono text-[var(--text-subtle)]">
                        Review status note: {lst.moderationNote}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {validUrl && (
                      <a
                        href={validUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-[var(--border-strong)] bg-background text-xs text-muted-foreground hover:text-foreground"
                      >
                        Job URL <ExternalLink className="w-3 h-3 text-[var(--brand-primary)]" />
                      </a>
                    )}
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setEditTarget({ ...lst })}
                      className="rounded-md border-[var(--border-strong)] bg-background hover:bg-secondary text-foreground"
                    >
                      <Edit3 className="w-3.5 h-3.5 text-[var(--brand-primary)]" />
                      Edit
                    </Button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(lst)}
                      title="Delete listing"
                      className="p-2 rounded-md text-muted-foreground hover:text-[var(--risk-high)] hover:bg-[var(--risk-high-bg)] transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </StaggerItem>
              );
            })}
          </StaggerGroup>
        )}
      </div>

      {/* Edit Listing Dialog */}
      <Dialog open={Boolean(editTarget)} onOpenChange={(open) => !open && setEditTarget(null)}>
        <DialogContent className="bg-card border border-[var(--border-strong)] text-foreground sm:max-w-xl">
          <DialogHeader>
            <DialogTitle className="text-base font-semibold text-foreground">
              Update Job Listing Information
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Editing a posting returns its moderation status to Pending Review.
            </DialogDescription>
          </DialogHeader>

          {editTarget && (
            <form onSubmit={handleSaveEdit} className="space-y-4 pt-2">
              <FormInput
                id="edit-title"
                label="Job Title"
                required
                value={editTarget.jobTitle}
                onChange={(e) => setEditTarget((p) => ({ ...p, jobTitle: e.target.value }))}
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <FormSelect
                  id="edit-type"
                  label="Job Type"
                  options={JOB_TYPES}
                  value={editTarget.jobType}
                  onChange={(e) => setEditTarget((p) => ({ ...p, jobType: e.target.value }))}
                />
                <FormSelect
                  id="edit-mode"
                  label="Work Mode"
                  options={WORK_MODES}
                  value={editTarget.workMode}
                  onChange={(e) => setEditTarget((p) => ({ ...p, workMode: e.target.value }))}
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <FormInput
                  id="edit-loc"
                  label="Location"
                  value={editTarget.jobLocation || ''}
                  onChange={(e) => setEditTarget((p) => ({ ...p, jobLocation: e.target.value }))}
                />
                <FormInput
                  id="edit-sal"
                  label="Salary / Stipend"
                  value={editTarget.salaryAmount || ''}
                  onChange={(e) => setEditTarget((p) => ({ ...p, salaryAmount: e.target.value }))}
                />
              </div>
              <FormInput
                id="edit-url"
                label="Application URL"
                value={editTarget.applicationUrl || ''}
                onChange={(e) => setEditTarget((p) => ({ ...p, applicationUrl: e.target.value }))}
              />
              <FormTextarea
                id="edit-desc"
                label="Job Description"
                required
                rows={4}
                maxLength={3500}
                value={editTarget.jobDescription}
                onChange={(e) => setEditTarget((p) => ({ ...p, jobDescription: e.target.value }))}
              />
              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setEditTarget(null)}
                  className="text-muted-foreground hover:text-foreground"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  className="rounded-md bg-[var(--cta-bg)] hover:bg-[var(--cta-hover)] text-[var(--cta-text)] font-semibold"
                >
                  Save Changes
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteRecruiterListing(deleteTarget.id)}
        title="Delete Job Listing"
        message={
          deleteTarget
            ? `Permanently delete "${deleteTarget.jobTitle}" (${deleteTarget.id})?`
            : ''
        }
        confirmLabel="Delete Listing"
      />
    </DashboardLayout>
  );
}
