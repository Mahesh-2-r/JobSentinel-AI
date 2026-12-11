import { useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Building2,
  CheckCircle2,
  FileText,
  Info,
  Mail,
  RotateCcw,
  ScanSearch,
  Sparkles,
} from 'lucide-react';
import { motion } from 'motion/react';
import { toast } from 'sonner';
import { PublicLayout } from '@/layouts/PublicLayout';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import {
  FeeQuestionField,
  TextAreaField,
  TextField,
} from '@/components/forms/FormFields';
import { ScanningOverlay } from '@/components/scanner/ScanningOverlay';
import { useAnalysisContext } from '@/context/AnalysisContext';
import { analyzeJobOpportunity, getSampleJobPresets } from '@/services/job.service';
import { ApiRequestError, USE_MOCK } from '@/services/api';
import type { JobScanInput } from '@/types/job.types';

function createEmptyForm(): JobScanInput {
  return {
    jobTitle: '',
    companyName: '',
    jobDescription: '',
    jobUrl: '',
    recruiterEmail: '',
    companyWebsite: '',
    salaryOffered: '',
    askedForFee: 'no',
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

export function ScanPage({ variant = 'public' }: { variant?: 'public' | 'job_seeker' }) {
  const navigate = useNavigate();
  const { recordScan } = useAnalysisContext();
  const presets = useMemo(() => getSampleJobPresets(), []);

  const [form, setForm] = useState<JobScanInput>(createEmptyForm);
  const [sampleCursor, setSampleCursor] = useState(0);
  const [errors, setErrors] = useState<Partial<Record<keyof JobScanInput, string>>>({});
  const [submitError, setSubmitError] = useState('');
  const [sampleLoadedMsg, setSampleLoadedMsg] = useState('');
  const [isScanning, setIsScanning] = useState(false);
  const [scanStage, setScanStage] = useState(0);

  const updateField = <K extends keyof JobScanInput>(field: K, value: JobScanInput[K]) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setSampleLoadedMsg('');
    if (submitError) setSubmitError('');
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const validate = (): boolean => {
    const next: Partial<Record<keyof JobScanInput, string>> = {};
    if (form.jobTitle.trim().length < 2) {
      next.jobTitle = 'Job title is required (at least 2 characters).';
    }
    if (!form.companyName.trim()) {
      next.companyName = 'Company name is required.';
    }
    if (form.jobDescription.trim().length < 15) {
      next.jobDescription = 'Please paste at least 15 characters of the job description.';
    }
    if (
      form.recruiterEmail?.trim() &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.recruiterEmail.trim())
    ) {
      next.recruiterEmail = 'Enter a valid recruiter email address.';
    }
    if (!isValidHttpOrDomain(form.jobUrl)) {
      next.jobUrl = 'Enter a valid public job URL (e.g. https://company.com/careers/job).';
    }
    if (!isValidHttpOrDomain(form.companyWebsite)) {
      next.companyWebsite = 'Enter a valid company website URL (e.g. https://company.com).';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleTrySample = (indexOverride?: number) => {
    const idx = typeof indexOverride === 'number' ? indexOverride : sampleCursor;
    const preset = presets[idx % presets.length];
    setForm({ ...preset.data });
    setErrors({});
    setSubmitError('');
    setSampleLoadedMsg(`Loaded: ${preset.label}`);
    toast.info(`Loaded preset: ${preset.label}`);
    setSampleCursor((idx + 1) % presets.length);
  };

  const handleClear = () => {
    setForm(createEmptyForm());
    setErrors({});
    setSubmitError('');
    setSampleLoadedMsg('');
    toast('Scanner form cleared.');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!validate()) {
      const msg = 'Please fix the highlighted fields below before running the analysis.';
      setSubmitError(msg);
      toast.error(msg);
      return;
    }

    setSubmitError('');
    setIsScanning(true);
    setScanStage(0);

    try {
      const result = await analyzeJobOpportunity(form, (stage) => setScanStage(stage));
      recordScan(result);
      toast.success(`Scan complete: ${result.riskLevel} Risk (${result.riskScore}/100)`);
      navigate(variant === 'job_seeker' ? `/job-seeker/analysis/${result.id}` : `/analysis/${result.id}`);
    } catch (err) {
      setIsScanning(false);
      if (err instanceof ApiRequestError) {
        setSubmitError(err.message);
        toast.error(err.message);
        const mappedErrors: Partial<Record<keyof JobScanInput, string>> = {};
        if (err.fieldErrors.job_title) mappedErrors.jobTitle = err.fieldErrors.job_title;
        if (err.fieldErrors.company_name) mappedErrors.companyName = err.fieldErrors.company_name;
        if (err.fieldErrors.job_description) {
          mappedErrors.jobDescription = err.fieldErrors.job_description;
        }
        if (err.fieldErrors.recruiter_email) {
          mappedErrors.recruiterEmail = err.fieldErrors.recruiter_email;
        }
        if (err.fieldErrors.application_url) {
          mappedErrors.jobUrl = err.fieldErrors.application_url;
        }
        if (err.fieldErrors.salary) mappedErrors.salaryOffered = err.fieldErrors.salary;
        if (Object.keys(mappedErrors).length > 0) {
          setErrors((prev) => ({ ...prev, ...mappedErrors }));
        }
      } else if (err instanceof Error) {
        setSubmitError(err.message);
      } else {
        setSubmitError('Unable to analyze job posting. Please check your inputs and retry.');
      }
    }
  };

  const completedSteps = [
    Boolean(form.jobTitle.trim() && form.companyName.trim()),
    Boolean(form.recruiterEmail?.trim() || form.companyWebsite?.trim() || form.jobUrl?.trim()),
    Boolean(form.jobDescription.trim().length >= 15),
  ].filter(Boolean).length;

  const content = (
    <>
      <section className={variant === 'job_seeker' ? '' : 'site-container py-10 sm:py-14'}>
        {/* Page Header */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="mb-8 flex flex-col gap-4 border-b border-[#E2E8F0] pb-6 md:flex-row md:items-end md:justify-between"
        >
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="primary">Public Job Scanner</Badge>
              <Badge variant="neutral" className="font-mono text-[11px]">
                {USE_MOCK ? 'Simulated Demo Mode' : 'FastAPI Connected'}
              </Badge>
            </div>
            <h1 className="font-display text-3xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-4xl">
              Scan a Job or Internship Posting
            </h1>
            <p className="max-w-2xl text-sm text-[#475569] sm:text-base">
              Submit suspicious posting details below to inspect Low, Medium, or High Risk warning
              signals and highlighted red-flag phrases—no login required.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Button type="button" variant="secondary" onClick={() => handleTrySample()}>
              <Sparkles className="w-4 h-4 text-[var(--emerald)] dark:text-[#66D1B6]" />
              Try Sample Job
            </Button>
            <Button type="button" variant="outline" onClick={handleClear}>
              <RotateCcw className="w-4 h-4" />
              Clear Form
            </Button>
          </div>
        </motion.div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
          {/* Main Scanner Form */}
          <form onSubmit={handleSubmit} className="lg:col-span-8 space-y-6" noValidate>
            {submitError && (
              <div
                role="alert"
                className="flex items-start gap-3 rounded-xl border border-[#FECDCA] bg-[#FEF3F2] p-4 text-sm text-[#B42318]"
              >
                <AlertCircle className="w-5 h-5 text-[#E5484D] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">Unable to complete analysis</p>
                  <p className="mt-0.5 text-xs leading-relaxed">{submitError}</p>
                </div>
              </div>
            )}

            {sampleLoadedMsg && (
              <div className="flex items-center gap-2.5 rounded-xl border border-[var(--status-low-border)] bg-[var(--emerald-soft)] px-4 py-3 text-xs font-medium text-[var(--emerald)] dark:text-[#66D1B6]">
                <CheckCircle2 className="w-4 h-4 text-[var(--emerald)] dark:text-[#66D1B6] shrink-0" />
                <span>{sampleLoadedMsg}</span>
              </div>
            )}

            {/* Section 1: Core Posting Info */}
            <Card className="p-6 space-y-5">
              <div className="flex items-center gap-2.5 border-b border-[#E2E8F0] pb-3.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--emerald-soft)] text-[var(--emerald)] dark:text-[#66D1B6]">
                  <Building2 className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-[#101B36]">1. Opportunity Details</h2>
                  <p className="text-xs text-[#64748B]">
                    Job title, hiring company, and external posting link
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <TextField
                  id="jobTitle"
                  label="Job Title"
                  required
                  placeholder="e.g. Remote Data Entry Intern"
                  value={form.jobTitle}
                  error={errors.jobTitle}
                  onChange={(e) => updateField('jobTitle', e.target.value)}
                />
                <TextField
                  id="companyName"
                  label="Company Name"
                  required
                  placeholder="e.g. Northstar Labs or Confidential"
                  value={form.companyName}
                  error={errors.companyName}
                  onChange={(e) => updateField('companyName', e.target.value)}
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <TextField
                  id="jobUrl"
                  label="Job URL"
                  optional
                  placeholder="https://company.com/careers/role"
                  value={form.jobUrl}
                  error={errors.jobUrl}
                  onChange={(e) => updateField('jobUrl', e.target.value)}
                />
                <TextField
                  id="salaryOffered"
                  label="Salary Offered"
                  optional
                  placeholder="e.g. ₹30,000 / month or $25/hr"
                  value={form.salaryOffered}
                  error={errors.salaryOffered}
                  onChange={(e) => updateField('salaryOffered', e.target.value)}
                />
              </div>
            </Card>

            {/* Section 2: Recruiter & Verification Signals */}
            <Card className="p-6 space-y-5">
              <div className="flex items-center gap-2.5 border-b border-[#E2E8F0] pb-3.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--emerald-soft)] text-[var(--emerald)] dark:text-[#66D1B6]">
                  <Mail className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-[#101B36]">
                    2. Recruiter Contact &amp; Fee Check
                  </h2>
                  <p className="text-xs text-[#64748B]">
                    Used to check domain consistency and upfront payment warning signs
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <TextField
                  id="recruiterEmail"
                  type="email"
                  label="Recruiter Email"
                  optional
                  placeholder="e.g. hr@company.com or hr.desk@gmail.com"
                  value={form.recruiterEmail}
                  error={errors.recruiterEmail}
                  onChange={(e) => updateField('recruiterEmail', e.target.value)}
                />
                <TextField
                  id="companyWebsite"
                  label="Company Website"
                  optional
                  placeholder="https://company.com"
                  value={form.companyWebsite}
                  error={errors.companyWebsite}
                  onChange={(e) => updateField('companyWebsite', e.target.value)}
                />
              </div>

              <FeeQuestionField
                value={form.askedForFee}
                onChange={(next) => updateField('askedForFee', next)}
              />
            </Card>

            {/* Section 3: Job Description */}
            <Card className="p-6 space-y-5">
              <div className="flex items-center gap-2.5 border-b border-[#E2E8F0] pb-3.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--emerald-soft)] text-[var(--emerald)] dark:text-[#66D1B6]">
                  <FileText className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-[#101B36]">3. Full Job Description</h2>
                  <p className="text-xs text-[#64748B]">
                    Paste the complete job post, WhatsApp/Telegram message, or email invitation
                  </p>
                </div>
              </div>

              <TextAreaField
                id="jobDescription"
                label="Job Description"
                required
                rows={7}
                placeholder="Paste the full job responsibilities, interview process, and application requirements..."
                value={form.jobDescription}
                error={errors.jobDescription}
                hint="Suspicious phrases inside this text will be highlighted on the result page with reasons."
                onChange={(e) => updateField('jobDescription', e.target.value)}
              />

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E2E8F0]">
                <p className="text-xs text-[#64748B]">
                  Results are {USE_MOCK ? 'simulated demo assessments' : 'returned by FastAPI'}—not
                  guarantees of legitimacy.
                </p>
                <div className="flex items-center gap-2.5">
                  <Button type="button" variant="secondary" onClick={handleClear}>
                    Clear Form
                  </Button>
                  <Button type="submit" variant="primary" size="lg" disabled={isScanning}>
                    <ScanSearch className="w-4 h-4" />
                    Analyse Job
                  </Button>
                </div>
              </div>
            </Card>
          </form>

          {/* Sticky Helper Rail */}
          <aside className="lg:col-span-4 lg:sticky lg:top-24 space-y-5">
            <Card className="p-5 space-y-4">
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono font-semibold uppercase tracking-wider text-[#64748B]">
                  Form Readiness
                </span>
                <span className="font-mono font-bold text-[var(--emerald)] dark:text-[#66D1B6]">
                  {completedSteps} / 3 sections
                </span>
              </div>
              <Progress
                value={Math.round((completedSteps / 3) * 100)}
                aria-label="Form completion readiness"
                className="h-2 bg-[var(--border-subtle)]"
                indicatorClassName="bg-[var(--emerald)]"
              />

              <div className="space-y-2 pt-2 border-t border-[#E2E8F0]">
                <p className="text-xs font-bold text-[#101B36]">Quick Sample Presets</p>
                <div className="space-y-2">
                  {presets.map((preset, idx) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handleTrySample(idx)}
                      className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-bg)] px-3.5 py-2.5 text-left transition-colors hover:border-[var(--emerald)] hover:bg-[var(--emerald-soft)] cursor-pointer"
                    >
                      <span className="block text-xs font-semibold text-[#101B36]">
                        {preset.label}
                      </span>
                      <span className="mt-0.5 block font-mono text-[10px] text-[var(--emerald)] dark:text-[#66D1B6]">
                        Click to autofill →
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </Card>

            <Card className="p-6 bg-[var(--navy)] text-white border-white/15 space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#66D1B6]">
                <Info className="w-4 h-4 shrink-0" />
                <span>Important Simulation Notice</span>
              </div>
              <p className="text-xs leading-relaxed text-slate-300">
                {USE_MOCK
                  ? 'Frontend Mock Mode (VITE_USE_MOCK=true) is active. Risk classifications and phrase highlights are simulated locally until the backend AI contract is connected.'
                  : 'Connected to the FastAPI backend via VITE_API_BASE_URL. Heuristic / model outputs remain indicative risk signals and must be verified independently.'}
              </p>
              <Link
                to="/#safety-guide"
                className="inline-flex items-center gap-1 text-xs font-semibold text-white hover:text-[#66D1B6]"
              >
                Read Recruitment Safety Guide
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </Card>
          </aside>
        </div>
      </section>

      <ScanningOverlay isOpen={isScanning} stageIndex={scanStage} jobTitle={form.jobTitle} />
    </>
  );

  if (variant === 'job_seeker') {
    return (
      <DashboardLayout
        title="Scan a Job"
        subtitle="Submit opportunity details for Low, Medium, or High Risk analysis"
      >
        {content}
      </DashboardLayout>
    );
  }

  return <PublicLayout>{content}</PublicLayout>;
}
