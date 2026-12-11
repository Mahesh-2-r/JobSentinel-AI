import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  Bookmark,
  Building2,
  Calendar,
  CheckCircle2,
  ExternalLink,
  Flag,
  Globe,
  Info,
  LayoutDashboard,
  Mail,
  ScanSearch,
  ShieldAlert,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import { motion } from 'motion/react';
import { toast } from 'sonner';
import { PublicLayout } from '@/layouts/PublicLayout';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { RiskBadge } from '@/components/common/RiskBadge';
import { RiskMeter } from '@/components/analysis/RiskMeter';
import { HighlightedDescription } from '@/components/analysis/HighlightedDescription';
import { useAnalysisContext } from '@/context/AnalysisContext';
import { fetchAnalysisResultById } from '@/services/job.service';
import { ApiRequestError } from '@/services/api';
import type { AnalysisResult } from '@/types/analysis.types';

function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getSafeHref(rawUrl?: string): string | null {
  const trimmed = rawUrl?.trim();
  if (!trimmed) return null;
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function AnalysisResultPage({ variant = 'public' }: { variant?: 'public' | 'job_seeker' }) {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { getScanById, toggleSaveResult, isResultSaved } = useAnalysisContext();

  const cached = id ? getScanById(id) : null;
  const [result, setResult] = useState<AnalysisResult | null>(cached);
  const [loading, setLoading] = useState(!cached);
  const [loadError, setLoadError] = useState('');
  const [saveFeedback, setSaveFeedback] = useState('');

  useEffect(() => {
    if (!id) {
      setLoading(false);
      return;
    }
    const localHit = getScanById(id);
    if (localHit) {
      setResult(localHit);
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    fetchAnalysisResultById(id)
      .then((fetched) => {
        if (!active) return;
        setResult(fetched);
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setLoadError(
          err instanceof ApiRequestError
            ? err.message
            : 'Unable to retrieve this analysis record.'
        );
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, getScanById]);

  const wrapLayout = (node: JSX.Element, headerTitle = 'Analysis Result') =>
    variant === 'job_seeker' ? (
      <DashboardLayout title={headerTitle} subtitle="Detailed opportunity risk assessment">
        {node}
      </DashboardLayout>
    ) : (
      <PublicLayout>{node}</PublicLayout>
    );

  if (loading) {
    return wrapLayout(
      <section className="mx-auto max-w-4xl px-4 py-20 text-center">
        <Card className="p-10 space-y-3">
          <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--emerald)] dark:text-[#66D1B6]">
            Loading Analysis Report...
          </p>
          <p className="text-sm text-[#64748B]">
            Retrieving risk assessment details for <span className="font-mono">{id}</span></p><div className="space-y-2.5 pt-2" aria-hidden="true"><div className="skeleton-shimmer h-5 w-48 mx-auto rounded-lg" /><div className="skeleton-shimmer h-20 w-full rounded-xl" /></div><p className="sr-only">
          </p>
        </Card>
      </section>
    );
  }

  if (!result) {
    return wrapLayout(
      <section className="mx-auto max-w-2xl px-4 py-20 text-center">
        <Card className="p-8 sm:p-10 space-y-5">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FEF3F2] border border-[#FECDCA] text-[#E5484D]">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <div className="space-y-2">
            <h1 className="text-2xl font-bold text-[#101B36]">Analysis Result Not Found</h1>
            <p className="text-sm text-[#475569]">
              {loadError ||
                'No analysis report matches this ID in your current session. Run a new job scan to generate an assessment.'}
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-3">
            <Button asChild variant="primary">
              <Link to={variant === 'job_seeker' ? '/job-seeker/scan' : '/scan'}>
                <ScanSearch className="w-4 h-4" />
                Scan a Job
              </Link>
            </Button>
            <Button asChild variant="secondary">
              <Link to={variant === 'job_seeker' ? '/job-seeker/dashboard' : '/'}>Back</Link>
            </Button>
          </div>
        </Card>
      </section>
    );
  }

  const saved = isResultSaved(result.id);
  const jobLink = getSafeHref(result.input.jobUrl);
  const websiteLink = getSafeHref(result.input.companyWebsite);

  const handleToggleSave = () => {
    const nowSaved = toggleSaveResult(result.id);
    const message = nowSaved
      ? 'Result saved to your local browser workspace.'
      : 'Removed from saved results.';
    setSaveFeedback(message);
    if (nowSaved) {
      toast.success(message);
    } else {
      toast(message);
    }
  };

  return wrapLayout(
    <section
      className={
        variant === 'job_seeker'
          ? 'space-y-8'
          : 'site-container py-10 sm:py-14 space-y-8'
      }
    >
        {/* Top Simulated Notice & Action Bar */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="space-y-4 border-b border-[#E2E8F0] pb-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <RiskBadge level={result.riskLevel} score={result.riskScore} />
              <Badge variant="neutral" className="font-mono text-[11px]">
                Simulated Demo Result
              </Badge>
              <span className="inline-flex items-center gap-1.5 font-mono text-xs text-[#64748B]">
                <Calendar className="w-3.5 h-3.5" />
                {formatDate(result.analyzedAt)}
              </span>
            </div>
            <span className="font-mono text-xs text-[#64748B]">ID: {result.id}</span>
          </div>

          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="space-y-1">
              <h1 className="font-display text-2xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-3xl">
                {result.input.jobTitle}
              </h1>
              <p className="text-sm font-medium text-[#475569]">{result.input.companyName}</p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <Button asChild variant="primary">
                <Link to={variant === 'job_seeker' ? '/job-seeker/scan' : '/scan'}>
                  <ScanSearch className="w-4 h-4" />
                  Scan Another Job
                </Link>
              </Button>
              <Button
                type="button"
                variant={saved ? 'navy' : 'secondary'}
                onClick={handleToggleSave}
              >
                <Bookmark className={`w-4 h-4 ${saved ? 'fill-current' : ''}`} />
                {saved ? 'Saved Result' : 'Save Result'}
              </Button>
              <Button asChild variant="outline">
                <Link to={`/job-seeker/report-scam?from=${encodeURIComponent(result.id)}`}>
                  <Flag className="w-4 h-4 text-[#E5484D]" />
                  Report Job
                </Link>
              </Button>
              <Button
                type="button"
                variant="ghost"
                onClick={() => navigate('/job-seeker/dashboard')}
              >
                <LayoutDashboard className="w-4 h-4" />
                Dashboard
              </Button>
            </div>
          </div>

          {saveFeedback && (
            <div className="inline-flex items-center gap-2 rounded-lg border border-[#ABEFC6] bg-[#ECFDF3] px-3 py-1.5 text-xs font-medium text-[#065F46]">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#16A36A]" />
              <span>{saveFeedback}</span>
            </div>
          )}
        </motion.div>

        {/* Verdict Meter + Submitted Job Details */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-5 p-6 space-y-5">
            <RiskMeter
              riskLevel={result.riskLevel}
              riskScore={result.riskScore}
              demoConfidence={result.demoConfidence}
            />

            <div className="border-t border-[#E2E8F0] pt-4 space-y-2">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#101B36]">
                Submitted Opportunity Metadata
              </h2>
              <dl className="grid grid-cols-1 gap-2.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <dt className="inline-flex items-center gap-1.5 text-[#64748B]">
                    <Building2 className="w-3.5 h-3.5" /> Company
                  </dt>
                  <dd className="font-semibold text-[#101B36] text-right">
                    {result.input.companyName}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="inline-flex items-center gap-1.5 text-[#64748B]">
                    <Mail className="w-3.5 h-3.5" /> Recruiter Email
                  </dt>
                  <dd className="font-mono text-[#101B36] text-right break-all">
                    {result.input.recruiterEmail || 'Not provided'}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="inline-flex items-center gap-1.5 text-[#64748B]">
                    <Wallet className="w-3.5 h-3.5" /> Salary Offered
                  </dt>
                  <dd className="font-medium text-[#101B36] text-right">
                    {result.input.salaryOffered || 'Not disclosed'}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="inline-flex items-center gap-1.5 text-[#64748B]">
                    <AlertTriangle className="w-3.5 h-3.5" /> Asked for Fee?
                  </dt>
                  <dd className="font-semibold text-[#101B36] capitalize">
                    {result.input.askedForFee}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="inline-flex items-center gap-1.5 text-[#64748B]">
                    <Globe className="w-3.5 h-3.5" /> Company Website
                  </dt>
                  <dd className="text-right">
                    {websiteLink ? (
                      <a
                        href={websiteLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-[#315EF5] hover:underline"
                      >
                        Visit Site <ExternalLink className="w-3 h-3" />
                      </a>
                    ) : (
                      <span className="text-[#64748B]">Not provided</span>
                    )}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="inline-flex items-center gap-1.5 text-[#64748B]">
                    <ExternalLink className="w-3.5 h-3.5" /> Job URL
                  </dt>
                  <dd className="text-right">
                    {jobLink ? (
                      <a
                        href={jobLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-[#315EF5] hover:underline"
                      >
                        Inspect Link <ExternalLink className="w-3 h-3" />
                      </a>
                    ) : (
                      <span className="text-[#64748B]">Not provided</span>
                    )}
                  </dd>
                </div>
              </dl>
            </div>
          </Card>

          {/* Explanation + Warning Signs */}
          <div className="lg:col-span-7 space-y-6">
            <Card className="p-6 space-y-4">
              <div className="flex items-center justify-between gap-2 border-b border-[#E2E8F0] pb-3">
                <h2 className="text-base font-bold text-[#101B36]">Assessment Explanation</h2>
                <Badge variant="primary" className="font-mono text-[10px]">
                  Demo Confidence: {result.demoConfidence}%
                </Badge>
              </div>
              <p className="text-sm leading-relaxed text-[#475569]">{result.explanation}</p>

              <div className="space-y-2.5 pt-2">
                <h3 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                  Key Warning Signs
                </h3>
                <ul className="space-y-2">
                  {result.warningSigns.map((sign, i) => (
                    <li
                      key={i}
                      className="flex items-start gap-2.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-xs sm:text-sm text-[#101B36]"
                    >
                      {result.riskLevel === 'Low' && result.indicators[0]?.severity === 'Low' ? (
                        <CheckCircle2 className="w-4 h-4 text-[#16A36A] shrink-0 mt-0.5" />
                      ) : (
                        <AlertTriangle
                          className="w-4 h-4 shrink-0 mt-0.5"
                          style={{
                            color: result.riskLevel === 'High' ? '#E5484D' : '#F2A93B',
                          }}
                        />
                      )}
                      <span>{sign}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </Card>

            {/* Indicator Matrix */}
            <Card className="p-6 space-y-4">
              <h2 className="text-base font-bold text-[#101B36]">Evaluated Risk Indicators</h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {result.indicators.map((ind) => (
                  <div
                    key={ind.id}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-xs font-bold text-[#101B36]">{ind.title}</h3>
                      <RiskBadge level={ind.severity} className="shrink-0 text-[10px] px-2 py-0" />
                    </div>
                    <p className="text-xs leading-relaxed text-[#475569]">{ind.summary}</p>
                    <p className="rounded bg-[var(--surface-bg)] px-2.5 py-1.5 font-mono text-[11px] text-[var(--text-muted)] break-words">
                      Evidence: {ind.evidence}
                    </p>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>

        {/* Highlighted Job Description Section (Override Requirement) */}
        {result.input.jobDescription && (
          <Card className="p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] pb-3.5">
              <div>
                <h2 className="text-lg font-bold text-[#101B36]">
                  Highlighted Job Description Inspection
                </h2>
                <p className="text-xs text-[#64748B]">
                  Suspicious phrases inside your submitted posting are highlighted with the reason
                  for each flag
                </p>
              </div>
              <Badge variant="neutral" className="font-mono text-[11px]">
                {result.highlightedPhrases.length} Flagged Phrase(s)
              </Badge>
            </div>

            <HighlightedDescription
              description={result.input.jobDescription}
              highlightedPhrases={result.highlightedPhrases}
            />
          </Card>
        )}

        {/* Safety Recommendations & Disclaimer */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-7 p-6 space-y-4">
            <div className="flex items-center gap-2 border-b border-[#E2E8F0] pb-3">
              <ShieldCheck className="w-5 h-5 text-[#16A36A]" />
              <h2 className="text-base font-bold text-[#101B36]">Safety Recommendations</h2>
            </div>
            <ul className="space-y-2.5">
              {result.recommendations.map((rec, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2.5 text-sm leading-relaxed text-[#475569]"
                >
                  <CheckCircle2 className="w-4 h-4 text-[#16A36A] shrink-0 mt-1" />
                  <span>{rec}</span>
                </li>
              ))}
            </ul>
          </Card>

          <Card className="lg:col-span-5 p-6 bg-[var(--status-medium-bg)] border-[var(--status-medium-border)] space-y-3 flex flex-col justify-between">
            <div className="space-y-2.5">
              <div className="flex items-center gap-2 text-[var(--status-medium)]">
                <Info className="w-5 h-5 shrink-0" />
                <h2 className="text-base font-bold">Simulated Demo Disclaimer</h2>
              </div>
              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                This assessment is a simulated frontend demonstration result (Low / Medium / High
                Risk) rather than a real trained AI prediction. A Low Risk classification does not
                guarantee that an employer or posting is genuine—always verify independently.
              </p>
            </div>
            <p className="font-mono text-[11px] text-[var(--text-muted)] pt-3 border-t border-[var(--status-medium-border)]">
              JobSentinel AI · Advisory Assessment Only
            </p>
          </Card>
        </div>
      </section>,
    `${result.input.jobTitle} — Risk Report`
  );
}
