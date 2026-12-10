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
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { FormInput, FormTextarea } from '../../components/shared/FormControls';
import { EmptyState } from '../../components/shared/EmptyState';
import { ConfirmDialog } from '../../components/shared/ConfirmDialog';
import { formatDisplayDate } from '../../utils/formatters';
import { useApp } from '../../context/AppContext';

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
        <div className="lg:col-span-7 space-y-5">
          {submitError && (
            <Alert className="bg-[#FF4D6A]/12 border-[#FF4D6A]/40 text-[#FF4D6A]">
              <AlertCircle className="w-4 h-4 text-[#FF4D6A]" />
              <AlertDescription className="text-xs text-[#F2F6F5]">{submitError}</AlertDescription>
            </Alert>
          )}

          {lastSubmitted && (
            <Alert className="bg-[#2EF2B8]/12 border-[#2EF2B8]/40 text-[#2EF2B8]">
              <CheckCircle2 className="w-4 h-4 text-[#2EF2B8]" />
              <AlertDescription className="text-xs text-[#F2F6F5]">
                Report <span className="font-mono font-semibold">{lastSubmitted.id}</span> for{' '}
                <strong>{lastSubmitted.jobTitle}</strong> ({lastSubmitted.companyName}) has been{' '}
                {lastSubmitted.status?.toLowerCase() || 'saved'} to your account log.
              </AlertDescription>
            </Alert>
          )}

          <form
            onSubmit={handleSubmit}
            noValidate
            className="border border-[#8F9FA6]/18 rounded-lg bg-[#0E1318] p-6 sm:p-8 space-y-5"
          >
            <div className="pb-4 border-b border-[#8F9FA6]/14 flex items-center gap-2.5">
              <Flag className="w-4 h-4 text-[#FF4D6A]" />
              <div>
                <h2 className="text-sm font-semibold text-[#F2F6F5]">Incident Submission Form</h2>
                <p className="text-xs text-[#8F9FA6]">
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
                className="block text-xs font-medium text-[#F2F6F5]"
              >
                Attach Screenshot / Evidence File <span className="text-[#8F9FA6]/75 font-normal">(Optional)</span>
              </label>
              <label
                htmlFor="rep-attachment"
                className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-md bg-[#080B0E] border border-dashed border-[#8F9FA6]/30 hover:border-[#2EF2B8]/60 cursor-pointer text-xs text-[#8F9FA6] transition-colors"
              >
                <span className="flex items-center gap-2 truncate">
                  <FileUp className="w-4 h-4 text-[#2EF2B8] shrink-0" />
                  <span className="truncate">
                    {form.attachmentName || 'Choose screenshot, PDF offer letter, or email export'}
                  </span>
                </span>
                <span className="text-[11px] font-mono text-[#2EF2B8] shrink-0">Browse</span>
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
              <span className="text-[11px] text-[#8F9FA6]">
                Reports remain private to your signed-in account.
              </span>
              <Button
                type="submit"
                disabled={submitting}
                className="rounded-md bg-[#FF4D6A] hover:bg-[#FF4D6A]/90 text-[#080B0E] font-semibold px-6"
              >
                <Send className="w-4 h-4" />
                {submitting ? 'Submitting...' : 'Submit Scam Report'}
              </Button>
            </div>
          </form>
        </div>

        {/* Right Submitted Reports Ledger */}
        <div className="lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-display font-semibold text-[#F2F6F5]">
                Your Submitted Reports ({reports.length})
              </h2>
              <p className="text-xs text-[#8F9FA6] mt-0.5">
                Isolated per account and persisted across refreshes
              </p>
            </div>
            <Link
              to="/awareness"
              className="text-xs font-medium text-[#2EF2B8] hover:text-[#C8FF3D] hover:underline"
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
            <div className="border border-[#8F9FA6]/18 rounded-lg bg-[#0E1318] divide-y divide-[#8F9FA6]/14">
              {reports.map((rep) => (
                <div key={rep.id} className="p-5 space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
                        <span className="text-[#FF4D6A]">{rep.id}</span>
                        <span className="text-[#586972]">·</span>
                        <span className="text-[#8F9FA6]">
                          {formatDisplayDate(rep.submittedAt, true)}
                        </span>
                      </div>
                      <h3 className="text-sm font-semibold text-[#F2F6F5] mt-1">
                        {rep.jobTitle}
                      </h3>
                      <p className="text-xs text-[#8F9FA6]">
                        {rep.companyName}
                        {rep.recruiterName ? ` · Recruiter: ${rep.recruiterName}` : ''}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(rep)}
                      title="Delete report"
                      className="p-1.5 rounded-md text-[#8F9FA6] hover:text-[#FF4D6A] hover:bg-[#FF4D6A]/12 transition-colors shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <p className="text-xs text-[#8F9FA6] leading-relaxed">{rep.description}</p>

                  {rep.contactInfo && (
                    <p className="text-[11px] font-mono text-[#F2F6F5]">
                      Contact: <span className="text-[#8F9FA6]">{rep.contactInfo}</span>
                    </p>
                  )}

                  {(rep.evidenceNotes || rep.attachmentName || rep.jobUrl) && (
                    <div className="pt-2 border-t border-[#8F9FA6]/12 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <div className="flex flex-wrap items-center gap-2 text-[#8F9FA6]">
                        {rep.attachmentName && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#141B22] border border-[#8F9FA6]/20 font-mono">
                            <Paperclip className="w-3 h-3 text-[#2EF2B8]" />
                            {rep.attachmentName}
                          </span>
                        )}
                        {rep.evidenceNotes && (
                          <span className="text-[#8F9FA6] line-clamp-1">
                            Evidence: {rep.evidenceNotes}
                          </span>
                        )}
                      </div>

                      {rep.jobUrl && isValidHttpUrl(rep.jobUrl) && (
                        <a
                          href={rep.jobUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[#2EF2B8] hover:text-[#C8FF3D] font-mono shrink-0"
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
        </div>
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
