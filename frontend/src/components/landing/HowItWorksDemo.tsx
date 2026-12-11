import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Loader2,
  ScanSearch,
  Sparkles,
} from 'lucide-react';
import { HeroPreviewCard } from '@/components/analysis/HeroPreviewCard';
import { RiskBadge } from '@/components/common/RiskBadge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ApiRequestError } from '@/services/api';
import type { AnalysisResult } from '@/types/analysis.types';
import { cn } from '@/lib/utils';

type DemoTab = 'illustrative' | 'live';

export function HowItWorksDemo() {
  const [activeTab, setActiveTab] = useState<DemoTab>('illustrative');

  const [jobTitle, setJobTitle] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [recruiterEmail, setRecruiterEmail] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [liveOutput, setLiveOutput] = useState<{
    result: AnalysisResult;
    modelName: string;
    modelStatus: string;
    isDemoFallback: boolean;
  } | null>(null);

  const handleLoadSample = () => {
    setJobTitle('Remote Data Entry Intern');
    setCompanyName('Confidential');
    setRecruiterEmail('hiring.desk99@gmail.com');
    setJobDescription(
      'No interview required! Easy typing job from home 1-2 hours daily. Pay a refundable registration deposit of $40 via UPI and message our coordinator on WhatsApp for instant onboarding.'
    );
    setError('');
    setLiveOutput(null);
  };

  const handleRunLiveAnalysis = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (jobTitle.trim().length < 2) {
      setError('Please enter a job title (at least 2 characters).');
      return;
    }
    if (!companyName.trim()) {
      setError('Please enter the company name (or "Unspecified").');
      return;
    }
    if (jobDescription.trim().length < 15) {
      setError('Please enter at least 15 characters of the job description.');
      return;
    }

    setSubmitting(true);
    try {
      const { analyzeJobViaApi } = await import('@/services/job.service');
      const output = await analyzeJobViaApi({
        jobTitle: jobTitle.trim(),
        companyName: companyName.trim(),
        recruiterEmail: recruiterEmail.trim() || undefined,
        jobDescription: jobDescription.trim(),
        askedForFee: 'unsure',
      });
      setLiveOutput(output);
    } catch (err) {
      if (err instanceof ApiRequestError) {
        setError(err.message);
      } else if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('Unable to reach the analysis service. Please ensure the backend server is running.');
      }
      setLiveOutput(null);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Product demonstration modes"
          className="inline-flex rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-1 shadow-2xs"
        >
          <button
            type="button"
            role="tab"
            id="demo-tab-illustrative"
            aria-selected={activeTab === 'illustrative'}
            aria-controls="demo-panel-illustrative"
            onClick={() => setActiveTab('illustrative')}
            className={cn(
              'min-h-11 sm:min-h-9 rounded-lg px-3.5 py-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--emerald)]',
              activeTab === 'illustrative'
                ? 'bg-[var(--emerald)] text-white shadow-[0_2px_8px_rgba(31,122,99,0.3)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            )}
          >
            Illustrative Walkthrough
          </button>
          <button
            type="button"
            role="tab"
            id="demo-tab-live"
            aria-selected={activeTab === 'live'}
            aria-controls="demo-panel-live"
            onClick={() => setActiveTab('live')}
            className={cn(
              'inline-flex min-h-11 sm:min-h-9 items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--emerald)]',
              activeTab === 'live'
                ? 'bg-[var(--emerald)] text-white shadow-[0_2px_8px_rgba(31,122,99,0.3)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            )}
          >
            <ScanSearch className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Live Job Scanner</span>
          </button>
        </div>

        <Link
          to="/scan"
          className="link-underline inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[var(--emerald)] dark:text-[#66D1B6]"
        >
          Open Full Scanner Page
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </Link>
      </div>

      {activeTab === 'illustrative' ? (
        <div
          id="demo-panel-illustrative"
          role="tabpanel"
          aria-labelledby="demo-tab-illustrative"
        >
          <HeroPreviewCard />
        </div>
      ) : (
        <Card
          id="demo-panel-live"
          role="tabpanel"
          aria-labelledby="demo-tab-live"
          className="p-5 sm:p-7 space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base sm:text-lg font-bold text-[var(--text-primary)]">
                  Analyze a Job Posting
                </h3>
                <Badge variant="primary" className="font-mono text-[11px]">
                  Live FastAPI /api/v1/analyze
                </Badge>
              </div>
              <p className="text-xs sm:text-sm text-[var(--text-muted)]">
                Submit real posting text below to run the backend risk analysis pipeline.
              </p>
            </div>
            <Button type="button" variant="secondary" size="sm" onClick={handleLoadSample}>
              <Sparkles className="w-3.5 h-3.5 text-[var(--emerald)] dark:text-[#66D1B6]" aria-hidden="true" />
              Fill Sample Text
            </Button>
          </div>

          <form onSubmit={handleRunLiveAnalysis} className="space-y-4" noValidate>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="how-job-title"
                  className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5"
                >
                  Job Title <span className="text-[#E5484D]">*</span>
                </label>
                <input
                  id="how-job-title"
                  type="text"
                  required
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                  placeholder="e.g. Software Engineer Intern"
                  className="min-h-11 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--surface-card)] px-3 text-base sm:text-sm text-[var(--text-primary)] placeholder:text-[var(--cool-gray)] focus:border-[var(--emerald)] focus:outline-none focus:ring-2 focus:ring-[var(--emerald)]/22"
                />
              </div>
              <div>
                <label
                  htmlFor="how-company-name"
                  className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5"
                >
                  Company Name <span className="text-[#E5484D]">*</span>
                </label>
                <input
                  id="how-company-name"
                  type="text"
                  required
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="e.g. Acme Systems"
                  className="min-h-11 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--surface-card)] px-3 text-base sm:text-sm text-[var(--text-primary)] placeholder:text-[var(--cool-gray)] focus:border-[var(--emerald)] focus:outline-none focus:ring-2 focus:ring-[var(--emerald)]/22"
                />
              </div>
              <div>
                <label
                  htmlFor="how-recruiter-email"
                  className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5"
                >
                  Recruiter Email
                </label>
                <input
                  id="how-recruiter-email"
                  type="email"
                  value={recruiterEmail}
                  onChange={(e) => setRecruiterEmail(e.target.value)}
                  placeholder="e.g. hr@company.com"
                  className="min-h-11 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--surface-card)] px-3 text-base sm:text-sm text-[var(--text-primary)] placeholder:text-[var(--cool-gray)] focus:border-[var(--emerald)] focus:outline-none focus:ring-2 focus:ring-[var(--emerald)]/22"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="how-job-desc"
                className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5"
              >
                Job Description <span className="text-[#E5484D]">*</span>
              </label>
              <textarea
                id="how-job-desc"
                rows={4}
                required
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                placeholder="Paste the job posting, internship offer, or recruiter message..."
                className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--surface-card)] p-3 text-base sm:text-sm text-[var(--text-primary)] placeholder:text-[var(--cool-gray)] focus:border-[var(--emerald)] focus:outline-none focus:ring-2 focus:ring-[var(--emerald)]/22"
              />
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-[#FECDCA] bg-[#FEF3F2] p-3.5 text-xs text-[#B42318] dark:border-[#F87171]/35 dark:bg-[#E5484D]/15 dark:text-[#FCA5A5]"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-[var(--text-muted)]">
                Need salary, website, or URL checks? Use the{' '}
                <Link to="/scan" className="font-semibold text-[var(--emerald)] dark:text-[#66D1B6] hover:underline">
                  full public scanner
                </Link>
                .
              </p>
              <Button type="submit" variant="primary" size="md" disabled={submitting}>
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    <span>Analyzing...</span>
                  </>
                ) : (
                  <>
                    <ScanSearch className="w-4 h-4" aria-hidden="true" />
                    <span>Run Analysis</span>
                  </>
                )}
              </Button>
            </div>
          </form>

          {liveOutput && (
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-alt)] p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <RiskBadge level={liveOutput.result.riskLevel} score={liveOutput.result.riskScore} />
                  <Badge variant="neutral" className="font-mono text-[11px]">
                    {liveOutput.modelName} ({liveOutput.modelStatus})
                  </Badge>
                </div>
                <Link
                  to={`/analysis/${liveOutput.result.id}`}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--emerald)] dark:text-[#66D1B6] hover:underline"
                >
                  Open Detailed Report
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
              </div>

              <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                {liveOutput.result.explanation}
              </p>

              {liveOutput.result.indicators.length > 0 && (
                <ul className="space-y-2">
                  {liveOutput.result.indicators.slice(0, 4).map((ind) => (
                    <li
                      key={ind.id}
                      className="flex items-start gap-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] px-3.5 py-2.5 text-xs"
                    >
                      {ind.severity === 'Low' ? (
                        <CheckCircle2 className="w-4 h-4 text-[#0F766E] dark:text-[#2DD4BF] shrink-0 mt-0.5" aria-hidden="true" />
                      ) : (
                        <AlertTriangle className="w-4 h-4 text-[#E5484D] dark:text-[#F87171] shrink-0 mt-0.5" aria-hidden="true" />
                      )}
                      <div>
                        <p className="font-semibold text-[var(--text-primary)]">{ind.title}</p>
                        <p className="text-[var(--text-secondary)] mt-0.5">{ind.summary}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
