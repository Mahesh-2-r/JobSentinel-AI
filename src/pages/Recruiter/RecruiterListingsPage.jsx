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
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { FormInput, FormSelect, FormTextarea } from '../../components/shared/FormControls';
import { EmptyState } from '../../components/shared/EmptyState';
import { ConfirmDialog } from '../../components/shared/ConfirmDialog';
import { JOB_TYPES, LISTING_STATUSES, WORK_MODES } from '../../models/opportunity';
import { formatDisplayDate } from '../../utils/formatters';
import { useApp } from '../../context/AppContext';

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
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#8F9FA6]/16">
          <div className="flex flex-wrap items-center gap-3 flex-1">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 text-[#8F9FA6] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search your job listings..."
                className="w-full h-9 pl-9 pr-3 rounded-md bg-[#0E1318] border border-[#8F9FA6]/22 text-sm text-[#F2F6F5] placeholder:text-[#586972] focus:outline-none focus:border-[#2EF2B8]"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter your listings by status"
              className="h-9 px-3 rounded-md bg-[#0E1318] border border-[#8F9FA6]/22 text-xs text-[#8F9FA6] focus:outline-none focus:border-[#2EF2B8]"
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
            className="rounded-md bg-[#C8FF3D] hover:bg-[#2EF2B8] text-[#080B0E] font-semibold shrink-0"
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
          <div className="border border-[#8F9FA6]/16 rounded-lg bg-[#0E1318] divide-y divide-[#8F9FA6]/14">
            {filtered.map((lst) => {
              const statusTone =
                lst.status === LISTING_STATUSES.ACTIVE
                  ? 'bg-[#2EF2B8]/12 border-[#2EF2B8]/35 text-[#2EF2B8]'
                  : lst.status === LISTING_STATUSES.REJECTED
                  ? 'bg-[#FF4D6A]/12 border-[#FF4D6A]/35 text-[#FF4D6A]'
                  : 'bg-[#F5A623]/12 border-[#F5A623]/35 text-[#F5A623]';
              const validUrl =
                lst.applicationUrl && /^https?:\/\//i.test(lst.applicationUrl)
                  ? lst.applicationUrl
                  : '';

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
                      <span className="text-[#8F9FA6]">{lst.id}</span>
                      <span className="text-[#586972]">·</span>
                      <span className="text-[#8F9FA6]">
                        Updated {formatDisplayDate(lst.updatedAt || lst.createdAt, true)}
                      </span>
                    </div>

                    <h3 className="text-base font-display font-semibold text-[#F2F6F5]">
                      {lst.jobTitle}
                    </h3>
                    <p className="text-xs text-[#8F9FA6]">
                      {lst.companyName} · {lst.jobType} ({lst.workMode}) ·{' '}
                      {lst.jobLocation || 'Location N/A'} ·{' '}
                      {lst.salaryAmount || 'Compensation N/A'}
                    </p>
                    <p className="text-xs text-[#8F9FA6] leading-relaxed">{lst.jobDescription}</p>
                    {lst.moderationNote && (
                      <p className="text-[11px] font-mono text-[#586972]">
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
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-[#8F9FA6]/25 bg-[#080B0E] text-xs text-[#8F9FA6] hover:text-[#F2F6F5]"
                      >
                        Job URL <ExternalLink className="w-3 h-3 text-[#2EF2B8]" />
                      </a>
                    )}
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setEditTarget({ ...lst })}
                      className="rounded-md border-[#8F9FA6]/25 bg-[#080B0E] hover:bg-[#141B22] text-[#F2F6F5]"
                    >
                      <Edit3 className="w-3.5 h-3.5 text-[#2EF2B8]" />
                      Edit
                    </Button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(lst)}
                      title="Delete listing"
                      className="p-2 rounded-md text-[#8F9FA6] hover:text-[#FF4D6A] hover:bg-[#FF4D6A]/12 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Edit Listing Dialog */}
      <Dialog open={Boolean(editTarget)} onOpenChange={(open) => !open && setEditTarget(null)}>
        <DialogContent className="bg-[#0E1318] border border-[#8F9FA6]/25 text-[#F2F6F5] sm:max-w-xl">
          <DialogHeader>
            <DialogTitle className="text-base font-semibold text-[#F2F6F5]">
              Update Job Listing Information
            </DialogTitle>
            <DialogDescription className="text-xs text-[#8F9FA6]">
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
                  className="text-[#8F9FA6] hover:text-[#F2F6F5]"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  className="rounded-md bg-[#C8FF3D] hover:bg-[#2EF2B8] text-[#080B0E] font-semibold"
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
