import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useDropzone, type FileRejection } from 'react-dropzone';
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileUp,
  Flag,
  Paperclip,
  Trash2,
  X,
} from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { toast } from 'sonner';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { TextAreaField, TextField } from '@/components/forms/FormFields';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { useAnalysisContext } from '@/context/AnalysisContext';
import { useAuth } from '@/context/AuthContext';
import { ApiRequestError } from '@/services/api';
import type { ScamReport } from '@/types/report.types';
import { cn } from '@/lib/utils';

interface ReportFormState {
  jobTitle: string;
  companyName: string;
  recruiterName: string;
  recruiterEmail: string;
  jobUrl: string;
  description: string;
  evidenceFileName: string;
}

const REPORTS_PAGE_SIZE = 5;
const MAX_EVIDENCE_BYTES = 5 * 1024 * 1024;

function createEmptyReport(): ReportFormState {
  return {
    jobTitle: '',
    companyName: '',
    recruiterName: '',
    recruiterEmail: '',
    jobUrl: '',
    description: '',
    evidenceFileName: '',
  };
}

function isValidHttpOrDomain(value?: string): boolean {
  const trimmed = value?.trim();
  if (!trimmed) return true;
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    return (
      (parsed.protocol === 'http:' || parsed.protocol === 'https:') &&
      parsed.hostname.includes('.')
    );
  } catch {
    return false;
  }
}

export function ReportScamPage() {
  const [searchParams] = useSearchParams();
  const fromAnalysisId = searchParams.get('from');
  const prefersReduced = useReducedMotion();
  const { session } = useAuth();
  const { reports, getScanById, submitReport, deleteReport } = useAnalysisContext();

  const [form, setForm] = useState<ReportFormState>(createEmptyReport);
  const [errors, setErrors] = useState<Partial<Record<keyof ReportFormState, string>>>({});
  const [dropError, setDropError] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ScamReport | null>(null);
  const [page, setPage] = useState(1);

  useEffect(() => {
    if (!fromAnalysisId) return;
    const scan = getScanById(fromAnalysisId);
    if (!scan) return;
    setForm({
      jobTitle: scan.input.jobTitle || '',
      companyName: scan.input.companyName || '',
      recruiterName: '',
      recruiterEmail: scan.input.recruiterEmail || '',
      jobUrl: scan.input.jobUrl || scan.input.companyWebsite || '',
      description: `Reported from scan ${scan.id} (${scan.riskLevel} Risk, ${scan.riskScore}/100): ${scan.explanation}`,
      evidenceFileName: '',
    });
  }, [fromAnalysisId, getScanById]);

  const updateField = <K extends keyof ReportFormState>(field: K, value: ReportFormState[K]) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setSubmitError('');
    setSuccessMsg('');
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const onDropAccepted = useCallback((acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (!file) return;
    const summary = `${file.name} (${Math.max(1, Math.round(file.size / 1024))} KB)`;
    setDropError('');
    setForm((prev) => ({ ...prev, evidenceFileName: summary }));
    toast.success(`Attached evidence metadata: ${file.name}`);
  }, []);

  const onDropRejected = useCallback((rejections: FileRejection[]) => {
    const first = rejections[0];
    const message =
      first?.errors[0]?.code === 'file-too-large'
        ? 'Evidence file exceeds the 5 MB limit.'
        : 'Unsupported file type. Upload PNG, JPG, WebP, PDF, or TXT.';
    setDropError(message);
    toast.error(message);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDropAccepted,
    onDropRejected,
    maxFiles: 1,
    maxSize: MAX_EVIDENCE_BYTES,
    accept: {
      'image/png': ['.png'],
      'image/jpeg': ['.jpg', '.jpeg'],
      'image/webp': ['.webp'],
      'application/pdf': ['.pdf'],
      'text/plain': ['.txt'],
    },
  });

  const validate = (): boolean => {
    const next: Partial<Record<keyof ReportFormState, string>> = {};
    if (form.jobTitle.trim().length < 2) {
      next.jobTitle = 'Job title is required (at least 2 characters).';
    }
    if (!form.companyName.trim()) {
      next.companyName = 'Company name is required.';
    }
    if (
      form.recruiterEmail.trim() &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.recruiterEmail.trim())
    ) {
      next.recruiterEmail = 'Enter a valid recruiter email address.';
    }
    if (!isValidHttpOrDomain(form.jobUrl)) {
      next.jobUrl = 'Enter a valid job posting URL.';
    }
    if (form.description.trim().length < 10) {
      next.description = 'Please describe the suspicious activity (at least 10 characters).';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!validate()) {
      const msg = 'Please resolve the highlighted fields before submitting.';
      setSubmitError(msg);
      toast.error(msg);
      return;
    }

    setSubmitting(true);
    setSubmitError('');
    setSuccessMsg('');

    try {
      const created = await submitReport({
        analysisId: fromAnalysisId || undefined,
        jobTitle: form.jobTitle.trim(),
        companyName: form.companyName.trim(),
        recruiterName: form.recruiterName.trim() || undefined,
        recruiterEmail: form.recruiterEmail.trim() || undefined,
        jobUrl: form.jobUrl.trim() || undefined,
        description: form.description.trim(),
        evidenceFileName: form.evidenceFileName || undefined,
        submittedByEmail: session.email || undefined,
      });
      setForm(createEmptyReport());
      setDropError('');
      setPage(1);
      const okText = `Scam report ${created.id} submitted (${created.status}).`;
      setSuccessMsg(okText);
      toast.success(okText);
    } catch (err) {
      const message =
        err instanceof ApiRequestError
          ? err.message
          : err instanceof Error
          ? err.message
          : 'Unable to submit scam report.';
      setSubmitError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  const totalPages = Math.max(1, Math.ceil(reports.length / REPORTS_PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pagedReports = reports.slice(
    (currentPage - 1) * REPORTS_PAGE_SIZE,
    currentPage * REPORTS_PAGE_SIZE
  );

  return (
    <DashboardLayout
      title="Report a Scam"
      subtitle="Document suspicious recruiters, payment demands, or phishing job links"
    >
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
        <Card className="lg:col-span-7 p-6 sm:p-8 space-y-5">
          <div className="border-b border-[var(--border-subtle)] pb-4 space-y-1">
            <h2 className="text-lg font-bold text-[var(--text-primary)]">Suspicious Opportunity Report</h2>
            <p className="text-xs text-[#64748B]">
              Submissions appear immediately in your report log below for review.
            </p>
          </div>

          {submitError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-[#FECDCA] bg-[#FEF3F2] p-3.5 text-xs text-[#B42318]"
            >
              <AlertCircle className="w-4 h-4 text-[#E5484D] shrink-0 mt-0.5" />
              <span>{submitError}</span>
            </div>
          )}

          {successMsg && (
            <div className="flex items-start gap-2.5 rounded-xl border border-[#ABEFC6] bg-[#ECFDF3] p-3.5 text-xs text-[#065F46]">
              <CheckCircle2 className="w-4 h-4 text-[#16A36A] shrink-0 mt-0.5" />
              <span>{successMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <TextField
                id="rep-job-title"
                label="Job Title"
                required
                placeholder="e.g. Remote Data Entry Intern"
                value={form.jobTitle}
                error={errors.jobTitle}
                onChange={(e) => updateField('jobTitle', e.target.value)}
              />
              <TextField
                id="rep-company"
                label="Company Name"
                required
                placeholder="e.g. QuickEarn Talent Hub"
                value={form.companyName}
                error={errors.companyName}
                onChange={(e) => updateField('companyName', e.target.value)}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <TextField
                id="rep-recruiter-name"
                label="Recruiter Name"
                optional
                placeholder="e.g. HR Talent Desk"
                value={form.recruiterName}
                onChange={(e) => updateField('recruiterName', e.target.value)}
              />
              <TextField
                id="rep-recruiter-email"
                type="email"
                label="Recruiter Email"
                optional
                placeholder="e.g. hr@gmail.com"
                value={form.recruiterEmail}
                error={errors.recruiterEmail}
                onChange={(e) => updateField('recruiterEmail', e.target.value)}
              />
            </div>

            <TextField
              id="rep-job-url"
              label="Job URL"
              optional
              placeholder="https://..."
              value={form.jobUrl}
              error={errors.jobUrl}
              onChange={(e) => updateField('jobUrl', e.target.value)}
            />

            <TextAreaField
              id="rep-description"
              label="Suspicious Activity Description"
              required
              rows={5}
              placeholder="Describe what made the posting suspicious (e.g., registration fee via UPI, Telegram onboarding, bank/OTP demand)..."
              value={form.description}
              error={errors.description}
              onChange={(e) => updateField('description', e.target.value)}
            />

            {/* Evidence Upload via react-dropzone */}
            <div className="space-y-1.5">
              <span className="block text-xs font-semibold text-[#101B36]">
                Evidence Attachment{' '}
                <span className="font-normal text-[#64748B]">
                  (Drag &amp; drop PNG, JPG, WebP, PDF, or TXT · max 5 MB)
                </span>
              </span>

              <div
                {...getRootProps()}
                className={cn(
                  'rounded-xl border border-dashed px-4 py-4 transition-[transform,border-color,background-color] duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--emerald)]',
                  isDragActive
                    ? 'border-[var(--emerald)] bg-[var(--emerald-soft)] scale-[1.01]'
                    : dropError
                    ? 'border-[#E5484D] bg-[#FEF3F2]/50'
                    : 'border-[var(--border-strong)] bg-[var(--surface-bg)] hover:border-[var(--emerald)] hover:bg-[var(--emerald-soft)]'
                )}
              >
                <input {...getInputProps({ id: 'rep-evidence-file', 'aria-label': 'Upload evidence file' })} />
                <div className="flex items-center justify-between gap-3 text-xs text-[#475569]">
                  <motion.div
                    animate={{ scale: prefersReduced ? 1 : isDragActive ? 1.02 : 1 }}
                    transition={{ duration: 0.15 }}
                    className="flex items-center gap-2.5 min-w-0"
                  >
                    {form.evidenceFileName ? (
                      <>
                        <Paperclip className="w-4 h-4 text-[#315EF5] shrink-0" />
                        <span className="font-medium text-[#101B36] truncate">
                          {form.evidenceFileName}
                        </span>
                      </>
                    ) : (
                      <>
                        <FileUp
                          className={cn(
                            'w-4 h-4 shrink-0',
                            isDragActive ? 'text-[#315EF5]' : 'text-[#64748B]'
                          )}
                        />
                        <span>
                          {isDragActive
                            ? 'Drop file here to attach evidence metadata...'
                            : 'Drag and drop screenshot or email PDF here, or click to browse'}
                        </span>
                      </>
                    )}
                  </motion.div>

                  {form.evidenceFileName ? (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        updateField('evidenceFileName', '');
                        setDropError('');
                        toast('Evidence attachment removed.');
                      }}
                      aria-label="Remove attached evidence"
                      className="inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] bg-white px-2.5 py-1 font-semibold text-[#E5484D] hover:bg-[#FEF3F2] shrink-0 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      Remove
                    </button>
                  ) : (
                    <span className="rounded-md border border-[#E2E8F0] bg-white px-2.5 py-1 font-semibold text-[#101B36] shrink-0">
                      Browse
                    </span>
                  )}
                </div>
              </div>

              {dropError && <p className="text-xs font-medium text-[#E5484D]">{dropError}</p>}
            </div>

            <div className="pt-2">
              <Button type="submit" variant="primary" size="lg" disabled={submitting}>
                <Flag className="w-4 h-4" />
                {submitting ? 'Submitting Report...' : 'Submit Scam Report'}
              </Button>
            </div>
          </form>
        </Card>

        {/* Paginated Submitted Reports Log */}
        <Card className="lg:col-span-5 p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
            <div>
              <h2 className="text-base font-bold text-[#101B36]">Your Submitted Reports</h2>
              <p className="text-xs text-[#64748B]">Updates immediately after submission</p>
            </div>
            <Badge variant="neutral" className="font-mono text-[11px]">
              {reports.length} Total
            </Badge>
          </div>

          {pagedReports.length === 0 ? (
            <p className="py-6 text-center text-xs text-[#64748B]">
              No scam reports submitted yet.
            </p>
          ) : (
            <>
              <div className="space-y-3">
                {pagedReports.map((rep) => (
                  <div
                    key={rep.id}
                    className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-[#101B36]">{rep.jobTitle}</p>
                        <p className="truncate text-xs text-[#64748B]">{rep.companyName}</p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <Badge
                          variant={
                            rep.status === 'Resolved'
                              ? 'low'
                              : rep.status === 'Under Review'
                              ? 'primary'
                              : 'medium'
                          }
                        >
                          {rep.status}
                        </Badge>
                        <button
                          type="button"
                          aria-label={`Delete report ${rep.jobTitle}`}
                          onClick={() => setDeleteTarget(rep)}
                          className="inline-flex h-11 w-11 sm:h-8 sm:w-8 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--status-high-bg)] hover:text-[#DC2626] transition-transform active:scale-95 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <p className="text-xs leading-relaxed text-[#475569] line-clamp-3">
                      {rep.description}
                    </p>
                    {rep.evidenceFileName && (
                      <p className="inline-flex items-center gap-1 font-mono text-[11px] text-[#315EF5]">
                        <Paperclip className="w-3 h-3" />
                        {rep.evidenceFileName}
                      </p>
                    )}
                  </div>
                ))}
              </div>

              {totalPages > 1 && (
                <div className="flex items-center justify-between border-t border-[#E2E8F0] pt-3 text-xs text-[#64748B]">
                  <span className="font-mono">
                    Page {currentPage} / {totalPages}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      disabled={currentPage <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                      Prev
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      disabled={currentPage >= totalPages}
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    >
                      Next
                      <ChevronRight className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </Card>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Scam Report"
        description={
          deleteTarget
            ? `Remove report for "${deleteTarget.jobTitle}" (${deleteTarget.companyName}) from your local report history?`
            : ''
        }
        onConfirm={() => {
          if (deleteTarget) {
            deleteReport(deleteTarget.id);
            toast.success('Scam report deleted.');
          }
        }}
      />
    </DashboardLayout>
  );
}
