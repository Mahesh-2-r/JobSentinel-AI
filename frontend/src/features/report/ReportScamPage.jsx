import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  FileUp,
  Flag,
  Paperclip,
  Send,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { AnimatePresence, motion } from 'motion/react';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { FormInput, FormTextarea } from '@/components/common/FormControls';
import { EmptyState } from '@/components/common/EmptyState';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { Reveal } from '@/components/motion/MotionPrimitives';
import { formatDisplayDate } from '@/lib/formatters';
import { useApp } from '@/app/providers/AppProvider';

function createEmptyReport() {
  return {
    companyName: '',
    jobTitle: '',
    jobUrl: '',
    recruiterName: '',
    contactInfo: '',
    description: '',
    evidenceNotes: '',
    attachmentName: '',
  };
}

function isValidHttpUrl(value = '') {
  const trimmed = value.trim();
  if (!trimmed) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function ReportScamPage() {
  const { reports, addReport, deleteReport, getAnalysisById } = useApp();
  const [searchParams] = useSearchParams();
  const fromAnalysisId = searchParams.get('from');

  const [form, setForm] = useState(createEmptyReport);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [lastSubmitted, setLastSubmitted] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  // Optional prefill when opened via "Report as Scam" from an analysis report
  useEffect(() => {
    if (!fromAnalysisId) return;
    const source = getAnalysisById(fromAnalysisId);
    if (!source) return;
    setForm({
      companyName: source.input.companyName || '',
      jobTitle: source.input.jobTitle || '',
      jobUrl: source.input.applicationUrl || source.input.companyWebsite || '',
      recruiterName: source.input.recruiterName || '',
      contactInfo: [source.input.recruiterEmail, source.input.recruiterContact]
        .filter(Boolean)
        .join(' · '),
      description:
        source.explainableReasons?.length > 0
          ? `Flagged during ScamShield scan (${source.riskScore}/100 ${source.riskLevel}): ${source.explainableReasons.join(' ')}`
          : source.input.jobDescription || '',
      evidenceNotes: source.input.applicationRequirements || '',
      attachmentName: '',
    });
  }, [fromAnalysisId, getAnalysisById]);

  const updateField = (field) => (e) => {
    const value = e.target.value;
    setForm((prev) => ({ ...prev, [field]: value }));
    if (submitError) setSubmitError('');
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) {
      setForm((prev) => ({ ...prev, attachmentName: '' }));
      return;
    }
    const sizeKb = Math.max(1, Math.round(file.size / 1024));
    setForm((prev) => ({
      ...prev,
      attachmentName: `${file.name} (${sizeKb} KB)`,
    }));
  };

  const validate = () => {
    const next = {};
    if (!form.companyName.trim()) {
      next.companyName = 'Company or organization name is required.';
    }
    if (!form.jobTitle.trim()) {
      next.jobTitle = 'Job or internship title is required.';
    }
    if (form.jobUrl.trim() && !isValidHttpUrl(form.jobUrl)) {
      next.jobUrl = 'Enter a valid URL starting with https:// or http://';
    }
    if (!form.description.trim() || form.description.trim().length < 20) {
      next.description = 'Please describe the suspicious activity (at least 20 characters).';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLastSubmitted(null);
    if (!validate()) {
      setSubmitError('Please fix the highlighted fields before submitting your scam report.');
      return;
    }

    setSubmitError('');
    setSubmitting(true);
    try {
      const saved = await addReport({
        companyName: form.companyName.trim(),
        jobTitle: form.jobTitle.trim(),
        jobUrl: form.jobUrl.trim(),
        recruiterName: form.recruiterName.trim(),
        contactInfo: form.contactInfo.trim(),
        description: form.description.trim(),
        evidenceNotes: form.evidenceNotes.trim(),
        attachmentName: form.attachmentName,
      });
      setLastSubmitted(saved);
      setForm(createEmptyReport());
      toast.success(`Scam report ${saved.id} submitted.`);
    } catch (err) {
      setSubmitError(err.message || 'Unable to submit scam report right now. Please retry.');
      toast.error(err.message || 'Report submission failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout
      title="Report a Scam"
      subtitle="Submit suspicious job advertisements, fake recruiters, or advance-fee demands"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Submission Form */}
        <Reveal className="lg:col-span-7 space-y-5">
          <AnimatePresence initial={false}>
            {submitError && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18 }}
              >
                <Alert className="bg-[var(--risk-high-bg)] border-[var(--risk-high-border)] text-[var(--risk-high)]">
                  <AlertCircle className="w-4 h-4 text-[var(--risk-high)]" />
                  <AlertDescription className="text-xs text-foreground">{submitError}</AlertDescription>
                </Alert>
              </motion.div>
            )}
          </AnimatePresence>

          <AnimatePresence initial={false}>
            {lastSubmitted && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2 }}
              >
                <Alert className="bg-[var(--risk-low-bg)] border-[var(--risk-low-border)] text-[var(--risk-low)]">
                  <CheckCircle2 className="w-4 h-4 text-[var(--risk-low)]" />
                  <AlertDescription className="text-xs text-foreground">
                    Report <span className="font-mono font-semibold">{lastSubmitted.id}</span> for{' '}
                    <strong>{lastSubmitted.jobTitle}</strong> ({lastSubmitted.companyName}) has been{' '}
                    {lastSubmitted.status?.toLowerCase() || 'saved'} to your account log.
                  </AlertDescription>
                </Alert>
              </motion.div>
            )}
          </AnimatePresence>

          <form
            onSubmit={handleSubmit}
            noValidate
            className="border border-border rounded-lg bg-card shadow-[var(--shadow-card)] p-6 sm:p-8 space-y-5"
          >
            <div className="pb-4 border-b border-border flex items-center gap-2.5">
              <Flag className="w-4 h-4 text-[var(--risk-high)]" />
              <div>
                <h2 className="text-sm font-semibold text-foreground">Incident Submission Form</h2>
                <p className="text-xs text-muted-foreground">
                  Provide all details you observed to document the suspicious recruitment activity
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormInput
                id="rep-company"
                label="Company Name"
                required
                placeholder="e.g., NovaTech Solutions"
                value={form.companyName}
                onChange={updateField('companyName')}
                error={errors.companyName}
              />
              <FormInput
                id="rep-title"
                label="Job Title"
                required
                placeholder="e.g., Frontend Developer Intern"
                value={form.jobTitle}
                onChange={updateField('jobTitle')}
                error={errors.jobTitle}
              />
              <FormInput
                id="rep-url"
                label="Job Posting URL"
                optional
                placeholder="https://example.com/jobs/123"
                value={form.jobUrl}
                onChange={updateField('jobUrl')}
                error={errors.jobUrl}
                className="md:col-span-2"
              />
              <FormInput
                id="rep-recruiter"
                label="Recruiter Name"
                optional
                placeholder="e.g., HR Desk / Rohan Sharma"
                value={form.recruiterName}
                onChange={updateField('recruiterName')}
              />
              <FormInput
                id="rep-contact"
                label="Contact Information"
                optional
                placeholder="Email, phone, WhatsApp, or Telegram"
                value={form.contactInfo}
                onChange={updateField('contactInfo')}
              />
            </div>

            <FormTextarea
              id="rep-desc"
              label="Description of Suspicious Activity"
              required
              rows={5}
              maxLength={2500}
              placeholder="Explain what happened: advance fees, fake domain email, Aadhaar/bank OTP demand, Telegram-only offer..."
              value={form.description}
              onChange={updateField('description')}
              error={errors.description}
            />

            <FormTextarea
              id="rep-evidence"
              label="Supporting Evidence Notes"
              optional
              rows={3}
              maxLength={1200}
              placeholder="Paste suspicious UPI IDs, quoted email headers, or links to screenshots..."
              value={form.evidenceNotes}
              onChange={updateField('evidenceNotes')}
            />

            <div className="space-y-1.5">
              <label
                htmlFor="rep-attachment"
                className="block text-xs font-medium text-foreground"
              >
                Attach Screenshot / Evidence File <span className="text-muted-foreground/75 font-normal">(Optional)</span>
              </label>
              <label
                htmlFor="rep-attachment"
                className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-md bg-background border border-dashed border-[var(--border-strong)] hover:border-[var(--brand-primary)]/60 cursor-pointer text-xs text-muted-foreground transition-colors"
              >
                <span className="flex items-center gap-2 truncate">
                  <FileUp className="w-4 h-4 text-[var(--brand-primary)] shrink-0" />
                  <span className="truncate">
                    {form.attachmentName || 'Choose screenshot, PDF offer letter, or email export'}
                  </span>
                </span>
                <span className="text-[11px] font-mono text-[var(--brand-primary)] shrink-0">Browse</span>
              </label>
              <input
                id="rep-attachment"
                type="file"
                accept="image/*,.pdf,.txt,.eml"
                onChange={handleFileChange}
                className="sr-only"
              />
            </div>

            <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
              <span className="text-[11px] text-muted-foreground">
                Reports remain private to your signed-in account.
              </span>
              <Button
                type="submit"
                disabled={submitting}
                className="rounded-md bg-destructive hover:bg-destructive/90 text-destructive-foreground font-semibold px-6"
              >
                <Send className="w-4 h-4" />
                {submitting ? 'Submitting...' : 'Submit Scam Report'}
              </Button>
            </div>
          </form>
        </Reveal>

        {/* Right Submitted Reports Ledger */}
        <Reveal delay={0.06} className="lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-display font-semibold text-foreground">
                Your Submitted Reports ({reports.length})
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Isolated per account and persisted across refreshes
              </p>
            </div>
            <Link
              to="/awareness"
              className="text-xs font-medium text-[var(--brand-primary)] hover:text-[var(--brand-secondary)] hover:underline"
            >
              Safety Guide
            </Link>
          </div>

          {reports.length === 0 ? (
            <EmptyState
              icon={ShieldAlert}
              title="No scam reports submitted yet"
              description="Any suspicious recruitment posting you document on the left will be stored privately under your account."
            />
          ) : (
            <div className="border border-border rounded-lg bg-card divide-y divide-border">
              {reports.map((rep) => (
                <div key={rep.id} className="p-5 space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
                        <span className="text-[var(--risk-high)]">{rep.id}</span>
                        <span className="text-[var(--text-subtle)]">·</span>
                        <span className="text-muted-foreground">
                          {formatDisplayDate(rep.submittedAt, true)}
                        </span>
                      </div>
                      <h3 className="text-sm font-semibold text-foreground mt-1">
                        {rep.jobTitle}
                      </h3>
                      <p className="text-xs text-muted-foreground">
                        {rep.companyName}
                        {rep.recruiterName ? ` · Recruiter: ${rep.recruiterName}` : ''}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(rep)}
                      title="Delete report"
                      className="p-1.5 rounded-md text-muted-foreground hover:text-[var(--risk-high)] hover:bg-[var(--risk-high-bg)] transition-colors shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <p className="text-xs text-muted-foreground leading-relaxed">{rep.description}</p>

                  {rep.contactInfo && (
                    <p className="text-[11px] font-mono text-foreground">
                      Contact: <span className="text-muted-foreground">{rep.contactInfo}</span>
                    </p>
                  )}

                  {(rep.evidenceNotes || rep.attachmentName || rep.jobUrl) && (
                    <div className="pt-2 border-t border-border flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <div className="flex flex-wrap items-center gap-2 text-muted-foreground">
                        {rep.attachmentName && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-secondary border border-border font-mono">
                            <Paperclip className="w-3 h-3 text-[var(--brand-primary)]" />
                            {rep.attachmentName}
                          </span>
                        )}
                        {rep.evidenceNotes && (
                          <span className="text-muted-foreground line-clamp-1">
                            Evidence: {rep.evidenceNotes}
                          </span>
                        )}
                      </div>

                      {rep.jobUrl && isValidHttpUrl(rep.jobUrl) && (
                        <a
                          href={rep.jobUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[var(--brand-primary)] hover:text-[var(--brand-secondary)] font-mono shrink-0"
                        >
                          Source URL
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </Reveal>
      </div>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteReport(deleteTarget.id)}
        title="Delete Scam Report"
        message={
          deleteTarget
            ? `Delete submitted scam report "${deleteTarget.jobTitle}" (${deleteTarget.companyName})?`
            : ''
        }
        confirmLabel="Delete Report"
      />
    </DashboardLayout>
  );
}
