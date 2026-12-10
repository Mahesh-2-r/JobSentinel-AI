import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, Briefcase, Info, PlusCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { AnimatePresence, motion } from 'motion/react';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { FormInput, FormSelect, FormTextarea } from '@/components/common/FormControls';
import { JOB_TYPES, PAYMENT_FREQUENCIES, WORK_MODES } from '@/domain/opportunity';
import { useApp } from '@/app/providers/AppProvider';

export function RecruiterSubmitJobPage() {
  const { user, submitRecruiterListing } = useApp();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    jobTitle: '',
    jobType: 'Full-time',
    workMode: 'Hybrid',
    companyName: user.companyName || user.institution || '',
    companyWebsite: user.companyWebsite || '',
    jobLocation: '',
    salaryAmount: '',
    paymentFrequency: 'Monthly',
    workHours: '40 hrs/week',
    applicationUrl: '',
    jobDescription: '',
    applicationRequirements: '',
  });
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const updateField = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
    if (submitError) setSubmitError('');
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const isValidUrl = (val = '') => {
    const trimmed = val.trim();
    if (!trimmed) return true;
    try {
      const parsed = new URL(trimmed);
      return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch {
      return false;
    }
  };

  const validate = () => {
    const next = {};
    if (!form.jobTitle.trim()) next.jobTitle = 'Job title is required.';
    if (!form.companyName.trim()) next.companyName = 'Company name is required.';
    if (form.companyWebsite.trim() && !isValidUrl(form.companyWebsite)) {
      next.companyWebsite = 'Enter a valid URL starting with https:// or http://';
    }
    if (form.applicationUrl.trim() && !isValidUrl(form.applicationUrl)) {
      next.applicationUrl = 'Enter a valid application URL starting with https:// or http://';
    }
    if (!form.jobDescription.trim() || form.jobDescription.trim().length < 30) {
      next.jobDescription = 'Provide a complete job description (at least 30 characters).';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');
    if (!validate()) {
      setSubmitError('Please fix the highlighted fields before submitting.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await submitRecruiterListing(form);
      toast.success(`Job listing "${created.jobTitle}" submitted (${created.status}).`);
      navigate('/recruiter/listings');
    } catch (err) {
      setSubmitError(err.message || 'Unable to submit job listing.');
      toast.error(err.message || 'Submission failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout
      title="Submit Job Listing"
      subtitle="Create a new recruitment opportunity for administrative moderation"
    >
      <div className="max-w-4xl space-y-5">
        <Alert className="bg-card border-[var(--brand-primary)]/30 text-foreground">
          <Info className="w-4 h-4 text-[var(--brand-primary)]" />
          <AlertDescription className="text-xs text-muted-foreground">
            Newly submitted listings enter <strong className="text-[var(--risk-medium)]">Pending</strong> review
            status until reviewed by an administrator. ScamShield does not mark external employers
            as verified without authorized verification.
          </AlertDescription>
        </Alert>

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
          className="border border-border rounded-lg bg-card shadow-[var(--shadow-card)] p-6 sm:p-8 space-y-6"
        >
          <div className="flex items-center gap-2.5 pb-4 border-b border-border">
            <Briefcase className="w-4 h-4 text-[var(--brand-primary)]" />
            <h2 className="text-sm font-semibold text-foreground">Opportunity Details</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormInput
              id="lst-title"
              label="Job Title"
              required
              placeholder="e.g., Full-Stack Engineering Intern"
              value={form.jobTitle}
              onChange={updateField('jobTitle')}
              error={errors.jobTitle}
            />
            <FormSelect
              id="lst-type"
              label="Job Type"
              required
              options={JOB_TYPES}
              value={form.jobType}
              onChange={updateField('jobType')}
            />
            <FormInput
              id="lst-company"
              label="Company Name"
              required
              value={form.companyName}
              onChange={updateField('companyName')}
              error={errors.companyName}
            />
            <FormInput
              id="lst-website"
              label="Company Website"
              optional
              placeholder="https://company.com"
              value={form.companyWebsite}
              onChange={updateField('companyWebsite')}
              error={errors.companyWebsite}
            />
            <FormInput
              id="lst-location"
              label="Job Location"
              optional
              placeholder="e.g., Bengaluru / Remote"
              value={form.jobLocation}
              onChange={updateField('jobLocation')}
            />
            <FormSelect
              id="lst-mode"
              label="Work Mode"
              required
              options={WORK_MODES}
              value={form.workMode}
              onChange={updateField('workMode')}
            />
            <FormInput
              id="lst-salary"
              label="Compensation / Stipend"
              optional
              placeholder="e.g., 30,000 INR"
              value={form.salaryAmount}
              onChange={updateField('salaryAmount')}
            />
            <FormSelect
              id="lst-freq"
              label="Payment Frequency"
              options={PAYMENT_FREQUENCIES}
              value={form.paymentFrequency}
              onChange={updateField('paymentFrequency')}
            />
            <FormInput
              id="lst-hours"
              label="Work Hours"
              optional
              value={form.workHours}
              onChange={updateField('workHours')}
            />
            <FormInput
              id="lst-url"
              label="Application URL"
              optional
              placeholder="https://company.com/careers/apply"
              value={form.applicationUrl}
              onChange={updateField('applicationUrl')}
              error={errors.applicationUrl}
            />
          </div>

          <FormTextarea
            id="lst-desc"
            label="Job Description"
            required
            rows={5}
            maxLength={3500}
            placeholder="Describe responsibilities, tech stack, interview stages, and mentorship..."
            value={form.jobDescription}
            onChange={updateField('jobDescription')}
            error={errors.jobDescription}
          />

          <FormTextarea
            id="lst-reqs"
            label="Application Requirements"
            optional
            rows={3}
            maxLength={1200}
            placeholder="Resume, portfolio, GitHub, etc."
            value={form.applicationRequirements}
            onChange={updateField('applicationRequirements')}
          />

          <div className="flex justify-end pt-2">
            <Button
              type="submit"
              disabled={submitting}
              className="rounded-md bg-[var(--cta-bg)] hover:bg-[var(--cta-hover)] text-[var(--cta-text)] font-semibold px-6"
            >
              <PlusCircle className="w-4 h-4" />
              {submitting ? 'Submitting...' : 'Submit Listing for Review'}
            </Button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
}
