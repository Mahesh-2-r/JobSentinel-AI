import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  BadgeDollarSign,
  Briefcase,
  CheckCircle2,
  FileText,
  HelpCircle,
  Info,
  RotateCcw,
  ScanSearch,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { AnimatePresence, motion } from 'motion/react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { FormInput, FormSelect, FormTextarea } from '@/components/common/FormControls';
import { MagneticButton } from '@/components/motion/MagneticButton';
import { Reveal } from '@/components/motion/MotionPrimitives';
import { ScanningOverlay } from '@/features/analyze/components/ScanningOverlay';
import {
  createEmptyOpportunityInput,
  JOB_TYPES,
  PAYMENT_FREQUENCIES,
  RECRUITMENT_PLATFORMS,
  WORK_MODES,
} from '@/domain/opportunity';
import { DEMO_OPPORTUNITY_PRESETS } from '@/domain/mockData';
import { analyzeOpportunity } from '@/features/analyze/services/analysisService';
import { useApp } from '@/app/providers/AppProvider';

export function AnalyzePage() {
  const { addAnalysis, backendStatus } = useApp();
  const navigate = useNavigate();

  const [form, setForm] = useState(() => createEmptyOpportunityInput());
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [isScanning, setIsScanning] = useState(false);
  const [scanStage, setScanStage] = useState(0);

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

  const completion = useMemo(() => {
    const sections = [
      Boolean(form.jobTitle.trim() && form.companyName.trim()),
      Boolean(form.recruiterEmail.trim() || form.recruitmentPlatform.trim()),
      Boolean(form.salaryAmount.trim() || form.experienceRequired.trim()),
      Boolean(form.jobDescription.trim().length >= 25),
    ];
    const done = sections.filter(Boolean).length;
    return { done, total: 4, pct: Math.round((done / 4) * 100), sections };
  }, [form]);

  const scrollToSection = (id) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const isValidUrl = (val = '') => {
    const trimmed = val.trim();
    if (!trimmed) return true;
    const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    try {
      const parsed = new URL(candidate);
      return (parsed.protocol === 'http:' || parsed.protocol === 'https:') && parsed.hostname.includes('.');
    } catch {
      return false;
    }
  };

  const validate = () => {
    const next = {};
    if (!form.jobTitle.trim()) next.jobTitle = 'Job or internship title is required.';
    if (!form.companyName.trim()) next.companyName = 'Company name is required.';
    if (form.companyWebsite.trim() && !isValidUrl(form.companyWebsite)) {
      next.companyWebsite = 'Enter a valid website URL (e.g., https://company.com).';
    }
    if (
      form.recruiterEmail.trim() &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.recruiterEmail.trim())
    ) {
      next.recruiterEmail = 'Enter a valid recruiter email format.';
    }
    if (form.applicationUrl.trim() && !isValidUrl(form.applicationUrl)) {
      next.applicationUrl = 'Enter a valid job posting URL starting with http:// or https://';
    }
    if (!form.jobDescription.trim() || form.jobDescription.trim().length < 25) {
      next.jobDescription = 'Please provide at least 25 characters of job description text.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleFillPreset = (key) => {
    const preset = DEMO_OPPORTUNITY_PRESETS[key];
    if (!preset) return;
    setForm({ ...preset.data });
    setErrors({});
    setSubmitError('');
    toast.success(`Loaded demo preset: ${preset.label}`);
  };

  const handleClear = () => {
    setForm(createEmptyOpportunityInput());
    setErrors({});
    setSubmitError('');
    toast('Form cleared.');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) {
      setSubmitError('Please fix the required fields highlighted below before running analysis.');
      toast.error('Please fix the highlighted fields before analyzing.');
      return;
    }

    setSubmitError('');
    setIsScanning(true);
    setScanStage(0);
    try {
      const result = await analyzeOpportunity(form, (stageIndex) => setScanStage(stageIndex));
      addAnalysis(result);
      toast.success(
        result.engineSource === 'backend-api'
          ? 'FastAPI risk analysis complete.'
          : 'Simulated risk assessment complete.'
      );
      navigate(`/results/${result.id}`);
    } catch (err) {
      setSubmitError(err.message || 'Analysis service failed. Please verify your inputs and retry.');
      toast.error(err.message || 'Unable to complete analysis.');
      setIsScanning(false);
    }
  };

  const stepPills = [
    { id: 'sec-job', num: '01', label: 'Job Details', done: completion.sections[0] },
    { id: 'sec-recruiter', num: '02', label: 'Recruiter', done: completion.sections[1] },
    { id: 'sec-comp', num: '03', label: 'Compensation', done: completion.sections[2] },
    { id: 'sec-desc', num: '04', label: 'Description', done: completion.sections[3] },
  ];

  return (
    <DashboardLayout
      title="Check a Job"
      subtitle={
        backendStatus?.connected
          ? `Connected to FastAPI Backend (${backendStatus.modelName})`
          : 'Paste a job description or posting URL for AI-assisted recruitment fraud detection'
      }
    >
      <TooltipProvider>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Sticky Telemetry Guide & Presets Rail */}
          <aside className="lg:col-span-4 lg:sticky lg:top-24 space-y-5">
            <div className="border border-border rounded-lg bg-card p-5 space-y-5">
              <div>
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="font-mono uppercase tracking-wider text-muted-foreground">
                    Completion ({completion.done}/{completion.total})
                  </span>
                  <span className="font-mono text-[var(--brand-primary)]">{completion.pct}%</span>
                </div>
                <Progress
                  value={completion.pct}
                  className="h-1.5 bg-secondary [&>[data-slot=progress-indicator]]:bg-gradient-to-r [&>[data-slot=progress-indicator]]:from-[var(--brand-primary)] [&>[data-slot=progress-indicator]]:to-[var(--brand-secondary)]"
                />
              </div>

              <div className="divide-y divide-border border-t border-b border-border">
                {stepPills.map((step) => (
                  <button
                    key={step.id}
                    type="button"
                    onClick={() => scrollToSection(step.id)}
                    className="w-full py-2.5 flex items-center justify-between gap-2 text-xs text-left hover:text-foreground transition-colors"
                  >
                    <span className="flex items-center gap-2.5">
                      <span className="font-mono text-[11px] text-[var(--brand-primary)]">{step.num}</span>
                      <span className={step.done ? 'text-foreground font-medium' : 'text-muted-foreground'}>
                        {step.label}
                      </span>
                    </span>
                    {step.done ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-[var(--brand-primary)] shrink-0" />
                    ) : (
                      <span className="w-1.5 h-1.5 rounded-full bg-[var(--text-subtle)] shrink-0" />
                    )}
                  </button>
                ))}
              </div>

              <div className="space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
                  <Sparkles className="w-3.5 h-3.5 text-[var(--brand-secondary)]" />
                  <span>Demo Autofill Presets</span>
                </div>
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  Load sample opportunities to inspect High, Medium, and Low risk output reports.
                </p>
                <div className="flex flex-col gap-2 pt-1">
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => handleFillPreset('highRisk')}
                    className="justify-start rounded-md bg-[var(--risk-high-bg)] hover:bg-[var(--risk-high)]/22 text-[var(--risk-high)] border border-[var(--risk-high-border)]"
                  >
                    Fill High-Risk Scam
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => handleFillPreset('mediumRisk')}
                    className="justify-start rounded-md bg-[var(--risk-medium-bg)] hover:bg-[var(--risk-medium)]/22 text-[var(--risk-medium)] border border-[var(--risk-medium-border)]"
                  >
                    Fill Medium-Risk
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleFillPreset('lowRisk')}
                    className="justify-start rounded-md border-[var(--brand-primary)]/35 bg-[var(--brand-primary)]/12 text-[var(--brand-primary)] hover:bg-[var(--brand-primary)]/22"
                  >
                    Fill Low-Risk Role
                  </Button>
                </div>
              </div>
            </div>

            <div className="flex items-start gap-2.5 px-1 text-xs text-muted-foreground leading-relaxed">
              <Info className="w-4 h-4 text-[var(--brand-primary)] shrink-0 mt-0.5" />
              <span>
                Simulated frontend analysis for demonstration — always verify employers
                independently.
              </span>
            </div>
          </aside>

          {/* Right Continuous Signal Intake Form */}
          <Reveal delay={0.05} className="lg:col-span-8 space-y-5">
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

            <form
              onSubmit={handleSubmit}
              noValidate
              className="border border-border rounded-lg bg-card shadow-[var(--shadow-card)] divide-y divide-border"
            >
              {/* SECTION 1 */}
              <div id="sec-job" className="p-6 sm:p-8 scroll-mt-20">
                <div className="flex items-center gap-3 mb-6">
                  <Briefcase className="w-4 h-4 text-[var(--brand-primary)]" />
                  <div>
                    <h2 className="text-sm font-semibold text-foreground">01 · Job Details</h2>
                    <p className="text-xs text-muted-foreground">Role title, organization, and work mode</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormInput
                    id="jobTitle"
                    label="Job Title"
                    required
                    placeholder="e.g., Frontend Developer Intern"
                    value={form.jobTitle}
                    onChange={updateField('jobTitle')}
                    error={errors.jobTitle}
                  />
                  <FormSelect
                    id="jobType"
                    label="Job Type"
                    required
                    options={JOB_TYPES}
                    value={form.jobType}
                    onChange={updateField('jobType')}
                  />
                  <FormInput
                    id="companyName"
                    label="Company Name"
                    required
                    placeholder="e.g., NovaTech Solutions"
                    value={form.companyName}
                    onChange={updateField('companyName')}
                    error={errors.companyName}
                  />
                  <FormInput
                    id="companyWebsite"
                    label="Company Website"
                    optional
                    placeholder="https://company.com"
                    value={form.companyWebsite}
                    onChange={updateField('companyWebsite')}
                    error={errors.companyWebsite}
                    hint="Leaving this blank or using http:// raises an unverified website indicator."
                  />
                  <FormInput
                    id="jobLocation"
                    label="Job Location"
                    optional
                    placeholder="e.g., Bengaluru / Remote"
                    value={form.jobLocation}
                    onChange={updateField('jobLocation')}
                  />
                  <FormSelect
                    id="workMode"
                    label="Work Mode"
                    required
                    options={WORK_MODES}
                    value={form.workMode}
                    onChange={updateField('workMode')}
                  />
                </div>
              </div>

              {/* SECTION 2 */}
              <div id="sec-recruiter" className="p-6 sm:p-8 scroll-mt-20">
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center gap-3">
                    <UserCheck className="w-4 h-4 text-[var(--brand-secondary)]" />
                    <div>
                      <h2 className="text-sm font-semibold text-foreground">
                        02 · Recruiter &amp; Application URL
                      </h2>
                      <p className="text-xs text-muted-foreground">
                        Outreach channel and email domain consistency checks
                      </p>
                    </div>
                  </div>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button type="button" className="text-muted-foreground hover:text-[var(--brand-primary)]">
                        <HelpCircle className="w-4 h-4" />
                      </button>
                    </TooltipTrigger>
                    <TooltipContent className="bg-secondary border-[var(--border-strong)] text-foreground max-w-xs text-xs">
                      Free webmail domains (@gmail.com, @yahoo.com) and shortened URLs (bit.ly)
                      increase recruiter risk scores.
                    </TooltipContent>
                  </Tooltip>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormInput
                    id="recruiterName"
                    label="Recruiter Name"
                    optional
                    placeholder="e.g., Rohan Sharma"
                    value={form.recruiterName}
                    onChange={updateField('recruiterName')}
                  />
                  <FormInput
                    id="recruiterEmail"
                    label="Recruiter Email"
                    optional
                    type="email"
                    placeholder="e.g., careers@company.com or hr@gmail.com"
                    value={form.recruiterEmail}
                    onChange={updateField('recruiterEmail')}
                    error={errors.recruiterEmail}
                  />
                  <FormInput
                    id="recruiterContact"
                    label="Recruiter Contact"
                    optional
                    placeholder="e.g., Phone, WhatsApp, or Telegram handle"
                    value={form.recruiterContact}
                    onChange={updateField('recruiterContact')}
                  />
                  <FormSelect
                    id="recruitmentPlatform"
                    label="Recruitment Platform"
                    options={RECRUITMENT_PLATFORMS}
                    value={form.recruitmentPlatform}
                    onChange={updateField('recruitmentPlatform')}
                  />
                  <FormInput
                    id="applicationUrl"
                    label="Job Posting / Application URL"
                    optional
                    placeholder="https://company.com/careers/apply"
                    value={form.applicationUrl}
                    onChange={updateField('applicationUrl')}
                    error={errors.applicationUrl}
                    className="md:col-span-2"
                  />
                </div>
              </div>

              {/* SECTION 3 */}
              <div id="sec-comp" className="p-6 sm:p-8 scroll-mt-20">
                <div className="flex items-center gap-3 mb-6">
                  <BadgeDollarSign className="w-4 h-4 text-[var(--risk-medium)]" />
                  <div>
                    <h2 className="text-sm font-semibold text-foreground">03 · Compensation</h2>
                    <p className="text-xs text-muted-foreground">
                      Evaluate salary or stipend claims against workload and experience
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormInput
                    id="salaryAmount"
                    label="Salary / Stipend"
                    optional
                    placeholder="e.g., 30,000 INR or $1,500"
                    value={form.salaryAmount}
                    onChange={updateField('salaryAmount')}
                  />
                  <FormSelect
                    id="paymentFrequency"
                    label="Payment Frequency"
                    options={PAYMENT_FREQUENCIES}
                    value={form.paymentFrequency}
                    onChange={updateField('paymentFrequency')}
                  />
                  <FormInput
                    id="experienceRequired"
                    label="Experience Required"
                    optional
                    placeholder="e.g., 0–1 years, Final-year student, Freshers"
                    value={form.experienceRequired}
                    onChange={updateField('experienceRequired')}
                  />
                  <FormInput
                    id="workHours"
                    label="Work Hours"
                    optional
                    placeholder="e.g., 40 hrs/week or 2 hrs/day"
                    value={form.workHours}
                    onChange={updateField('workHours')}
                  />
                </div>
              </div>

              {/* SECTION 4 */}
              <div id="sec-desc" className="p-6 sm:p-8 scroll-mt-20">
                <div className="flex items-center gap-3 mb-6">
                  <FileText className="w-4 h-4 text-[var(--brand-primary)]" />
                  <div>
                    <h2 className="text-sm font-semibold text-foreground">
                      04 · Job Description &amp; Requirements
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      Paste full posting text, requested documents, and any upfront fee requirements
                    </p>
                  </div>
                </div>

                <div className="space-y-4">
                  <FormTextarea
                    id="jobDescription"
                    label="Complete Job Description"
                    required
                    rows={7}
                    maxLength={4000}
                    placeholder="Paste the full job advertisement, responsibilities, selection process, and promises..."
                    value={form.jobDescription}
                    onChange={updateField('jobDescription')}
                    error={errors.jobDescription}
                  />

                  <FormTextarea
                    id="applicationRequirements"
                    label="Application Requirements"
                    optional
                    rows={3}
                    maxLength={1500}
                    placeholder="Mention any requested fees, deposits, IDs (Aadhaar/PAN/SSN), bank details, or portfolio links..."
                    value={form.applicationRequirements}
                    onChange={updateField('applicationRequirements')}
                  />

                  <FormTextarea
                    id="additionalNotes"
                    label="Additional Notes"
                    optional
                    rows={2}
                    maxLength={1000}
                    placeholder="Any extra context from recruiter calls, WhatsApp messages, or emails..."
                    value={form.additionalNotes}
                    onChange={updateField('additionalNotes')}
                  />
                </div>
              </div>

              {/* Form Footer Bar */}
              <div className="p-6 sm:px-8 flex flex-wrap items-center justify-between gap-4 bg-[var(--bg-sidebar)]">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={handleClear}
                  className="rounded-md text-muted-foreground hover:text-foreground hover:bg-secondary"
                >
                  <RotateCcw className="w-4 h-4" />
                  Clear Form
                </Button>
                <MagneticButton strength={0.14}>
                  <Button
                    type="submit"
                    size="lg"
                    className="rounded-md bg-[var(--cta-bg)] hover:bg-[var(--cta-hover)] text-[var(--cta-text)] font-semibold px-7"
                  >
                    <ScanSearch className="w-4 h-4" />
                    Analyze Job
                  </Button>
                </MagneticButton>
              </div>
            </form>
          </Reveal>
        </div>
      </TooltipProvider>

      <ScanningOverlay
        isOpen={isScanning}
        currentStageIndex={scanStage}
        jobTitle={form.jobTitle}
        submittedJob={form}
      />
    </DashboardLayout>
  );
}
