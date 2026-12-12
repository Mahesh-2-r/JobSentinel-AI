import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  BadgeDollarSign,
  Bookmark,
  Building2,
  Calendar,
  CheckCircle2,
  Cpu,
  ExternalLink,
  FileSearch,
  Flag,
  Globe,
  Info,
  LayoutDashboard,
  Mail,
  RotateCw,
  ScanSearch,
  ShieldAlert,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { toast } from 'sonner';
import { PublicLayout } from '@/layouts/PublicLayout';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/watermelon/accordion';
import { RiskMeter } from '@/components/analysis/RiskMeter';
import { SalaryRealitySection } from '@/components/analysis/SalaryRealitySection';
import { RecruitmentTrustGraphSection } from '@/components/analysis/RecruitmentTrustGraphSection';
import { ScamEvidenceSection } from '@/components/analysis/ScamEvidenceSection';
import { RecommendedActionsSection } from '@/components/analysis/RecommendedActionsSection';
import { useAnalysisContext } from '@/context/AnalysisContext';
import { fetchAnalysisResultById } from '@/services/job.service';
import { ApiRequestError } from '@/services/api';
import { getAssessmentTierMeta } from '@/utils/risk';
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

export function AnalysisResultPage({
  variant = 'public',
}: {
  variant?: 'public' | 'job_seeker';
}) {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const prefersReduced = useReducedMotion();
  const { getScanById, toggleSaveResult, isResultSaved } = useAnalysisContext();

  const cached = id ? getScanById(id) : null;
  const [result, setResult] = useState<AnalysisResult | null>(cached);
  const [loading, setLoading] = useState(!cached || cached.salaryReality === undefined);
  const [loadError, setLoadError] = useState('');
  const [saveFeedback, setSaveFeedback] = useState('');
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    if (!id) {
      setLoading(false);
      return;
    }

    let active = true;
    const localHit = getScanById(id);
    if (localHit && localHit.salaryReality !== undefined) {
      setResult(localHit);
      setLoading(false);
      return;
    }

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
      <DashboardLayout
        title={headerTitle}
        subtitle="Salary reality check, recruiter trust verification, scam evidence & recommended steps"
      >
        {node}
      </DashboardLayout>
    ) : (
      <PublicLayout>{node}</PublicLayout>
    );

  if (loading) {
    return wrapLayout(
      <section className="mx-auto max-w-4xl px-4 py-20 text-center">
        <Card className="p-10 space-y-3">
          <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[#2563EB] dark:text-[#60A5FA]">
            Loading Job Analysis Report...
          </p>
          <p className="text-sm text-[var(--text-muted)]">
            Retrieving analysis details for <span className="font-mono">{id}</span>
          </p>
          <div className="space-y-2.5 pt-2" aria-hidden="true">
            <div className="skeleton-shimmer h-5 w-48 mx-auto rounded-lg" />
            <div className="skeleton-shimmer h-20 w-full rounded-xl" />
          </div>
        </Card>
      </section>
    );
  }

  if (!result) {
    return wrapLayout(
      <section className="mx-auto max-w-2xl px-4 py-20 text-center">
        <Card className="p-8 sm:p-10 space-y-5">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--status-high-bg)] border border-[var(--status-high-border)] text-[#DC2626]">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <div className="space-y-2">
            <h1 className="text-2xl font-bold text-[var(--text-primary)]">
              Analysis Result Not Found
            </h1>
            <p className="text-sm text-[var(--text-secondary)]">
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
              <Link to={variant === 'job_seeker' ? '/job-seeker/dashboard' : '/'}>
                Back
              </Link>
            </Button>
          </div>
        </Card>
      </section>
    );
  }

  const saved = isResultSaved(result.id);
  const jobLink = getSafeHref(result.input.jobUrl);
  const websiteLink = getSafeHref(result.input.companyWebsite);
  const tierMeta = getAssessmentTierMeta(
    result.modelAssessment?.assessment_tier,
    result.riskLevel
  );
  const tierBadgeVariant: 'high' | 'medium' | 'neutral' | 'low' =
    tierMeta.tier === 'High concern'
      ? 'high'
      : tierMeta.tier === 'Moderate concern'
      ? 'medium'
      : tierMeta.tier === 'Insufficient information'
      ? 'neutral'
      : 'low';

  const simpleSalaryText =
    result.salaryReality?.simple_assessment ||
    (result.salaryReality?.status === 'Within Expected Range'
      ? 'Within expected range'
      : result.salaryReality?.status === 'Above Typical Range' ||
        result.salaryReality?.status === 'Unusually High'
      ? 'Above expected range'
      : result.salaryReality?.status === 'Below Typical Range'
      ? 'Below expected range'
      : 'Insufficient market data');

  const trustItems = result.trustGraph?.verification_items ?? [];
  const hasSuspiciousTrust =
    trustItems.some((item) => item.status === 'Suspicious') ||
    (result.trustGraph?.suspicious_count ?? 0) > 0 ||
    (result.trustGraph?.inconsistent_count ?? 0) > 0;
  const hasVerifiedTrust =
    trustItems.some((item) => item.status === 'Verified' || item.status === 'Consistent') ||
    (result.trustGraph?.verified_count ?? 0) > 0 ||
    (result.trustGraph?.consistent_count ?? 0) > 0;
  const trustHeadline = hasSuspiciousTrust
    ? 'Concerns found'
    : hasVerifiedTrust
    ? 'Domain consistent'
    : 'Unverified details';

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
          ? 'space-y-7'
          : 'site-container py-10 sm:py-14 space-y-7'
      }
    >
      {/* Top Action Bar */}
      <motion.div
        initial={prefersReduced ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={prefersReduced ? { duration: 0 } : { duration: 0.25 }}
        className="space-y-4 border-b border-[var(--border-subtle)] pb-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={tierBadgeVariant} className="text-xs font-bold px-3 py-1">
              {tierMeta.label}
            </Badge>
            {result.parentAnalysisId && (
              <Badge variant="neutral" className="font-mono text-[11px]">
                Re-scan of {result.parentAnalysisId}
              </Badge>
            )}
            <span className="inline-flex items-center gap-1.5 font-mono text-xs text-[var(--text-muted)]">
              <Calendar className="w-3.5 h-3.5" />
              {formatDate(result.analyzedAt)}
            </span>
          </div>
          <span className="font-mono text-xs text-[var(--text-muted)]">ID: {result.id}</span>
        </div>

        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-1">
            <h1 className="font-display text-2xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-3xl">
              {result.input.jobTitle}
            </h1>
            <p className="text-sm font-medium text-[var(--text-secondary)]">
              {result.input.companyName || 'Employer name omitted'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Button asChild variant="primary">
              <Link
                to={`${variant === 'job_seeker' ? '/job-seeker/scan' : '/scan'}?rescan=${encodeURIComponent(result.id)}`}
              >
                <RotateCw className="w-4 h-4" />
                Scan Again / Edit
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link to={variant === 'job_seeker' ? '/job-seeker/scan' : '/scan'}>
                <ScanSearch className="w-4 h-4" />
                New Scan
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
                <Flag className="w-4 h-4 text-[#DC2626]" />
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
          <div className="inline-flex items-center gap-2 rounded-lg border border-[var(--status-low-border)] bg-[var(--status-low-bg)] px-3 py-1.5 text-xs font-medium text-[#0F766E] dark:text-[#2DD4BF]">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span>{saveFeedback}</span>
          </div>
        )}
      </motion.div>

      {/* Three Plain-Language Answers At a Glance */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <button
          type="button"
          onClick={() => setActiveTab('salary')}
          className="text-left rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 shadow-2xs transition-all hover:border-[#2563EB] cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2563EB] dark:text-[#60A5FA]">
              <BadgeDollarSign className="h-4 w-4" />
              1. Salary Reasonable?
            </span>
            <Badge
              variant={
                simpleSalaryText === 'Within expected range'
                  ? 'low'
                  : simpleSalaryText === 'Insufficient market data'
                  ? 'neutral'
                  : result.salaryReality?.status === 'Unusually High'
                  ? 'high'
                  : 'primary'
              }
              className="text-[10px]"
            >
              {simpleSalaryText}
            </Badge>
          </div>
          <p className="mt-2 text-xs text-[var(--text-secondary)] line-clamp-2">
            {result.salaryReality?.short_explanation ||
              result.salaryReality?.advertised_salary_raw ||
              'Compare advertised pay against comparable market roles'}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('graph')}
          className="text-left rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 shadow-2xs transition-all hover:border-[#0F766E] cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0F766E] dark:text-[#2DD4BF]">
              <ShieldCheck className="h-4 w-4" />
              2. Who Is Recruiting?
            </span>
            <Badge
              variant={hasSuspiciousTrust ? 'high' : hasVerifiedTrust ? 'primary' : 'neutral'}
              className="text-[10px]"
            >
              {trustHeadline}
            </Badge>
          </div>
          <p className="mt-2 text-xs text-[var(--text-secondary)] line-clamp-2">
            Check company identity, recruiter email domain, website, and contact consistency
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('evidence')}
          className="text-left rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 shadow-2xs transition-all hover:border-[#DC2626] cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#DC2626] dark:text-[#F87171]">
              <FileSearch className="h-4 w-4" />
              3. Specific Warnings?
            </span>
            <Badge
              variant={
                (result.scamEvidence?.direct_evidence_count ?? 0) > 0
                  ? 'high'
                  : (result.scamEvidence?.suspicious_indicator_count ?? 0) > 0
                  ? 'medium'
                  : 'low'
              }
              className="text-[10px]"
            >
              {result.scamEvidence
                ? `${result.scamEvidence.direct_evidence_count} Direct · ${result.scamEvidence.suspicious_indicator_count} Caution`
                : '0 Direct'}
            </Badge>
          </div>
          <p className="mt-2 text-xs text-[var(--text-secondary)] line-clamp-2">
            {result.scamEvidence?.summary || 'Review warning signs and recommended actions'}
          </p>
        </button>
      </div>

      {/* OVERALL ASSESSMENT CARD */}
      <Card className="p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#2563EB] dark:bg-[#2563EB]/15 dark:text-[#60A5FA]">
              <Cpu className="h-4.5 w-4.5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-[var(--text-primary)]">
                Overall Risk Assessment
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Combines Adaption AI classification, payment/identity rules, salary context, and domain consistency
              </p>
            </div>
          </div>

          <Badge variant={tierBadgeVariant} className="text-xs font-bold px-3 py-1">
            {tierMeta.label}
          </Badge>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-5 space-y-5">
            <RiskMeter
              riskLevel={result.riskLevel}
              riskScore={result.riskScore}
              assessmentTier={result.modelAssessment?.assessment_tier}
              uncertaintyNote={result.modelAssessment?.uncertainty_note}
            />

            <div className="border-t border-[var(--border-subtle)] pt-4 space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
                Submitted Opportunity Details
              </h3>
              <dl className="grid grid-cols-1 gap-2.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <dt className="inline-flex items-center gap-1.5 text-[var(--text-muted)]">
                    <Building2 className="w-3.5 h-3.5" /> Company
                  </dt>
                  <dd className="font-semibold text-[var(--text-primary)] text-right">
                    {result.input.companyName || 'Omitted'}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="inline-flex items-center gap-1.5 text-[var(--text-muted)]">
                    <Mail className="w-3.5 h-3.5" /> Recruiter Email
                  </dt>
                  <dd className="font-mono text-[var(--text-primary)] text-right break-all">
                    {result.input.recruiterEmail || 'Not provided'}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="inline-flex items-center gap-1.5 text-[var(--text-muted)]">
                    <Wallet className="w-3.5 h-3.5" /> Salary Offered
                  </dt>
                  <dd className="font-medium text-[var(--text-primary)] text-right">
                    {result.input.salaryOffered || 'Not disclosed'}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="inline-flex items-center gap-1.5 text-[var(--text-muted)]">
                    <AlertTriangle className="w-3.5 h-3.5" /> Asked for Fee?
                  </dt>
                  <dd className="font-semibold text-[var(--text-primary)] capitalize">
                    {result.input.askedForFee}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="inline-flex items-center gap-1.5 text-[var(--text-muted)]">
                    <Globe className="w-3.5 h-3.5" /> Company Website
                  </dt>
                  <dd className="text-right">
                    {websiteLink ? (
                      <a
                        href={websiteLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-[#2563EB] hover:underline"
                      >
                        Visit Site <ExternalLink className="w-3 h-3" />
                      </a>
                    ) : (
                      <span className="text-[var(--text-muted)]">Not provided</span>
                    )}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="inline-flex items-center gap-1.5 text-[var(--text-muted)]">
                    <ExternalLink className="w-3.5 h-3.5" /> Job URL
                  </dt>
                  <dd className="text-right">
                    {jobLink ? (
                      <a
                        href={jobLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-[#2563EB] hover:underline"
                      >
                        Inspect Link <ExternalLink className="w-3 h-3" />
                      </a>
                    ) : (
                      <span className="text-[var(--text-muted)]">Not provided</span>
                    )}
                  </dd>
                </div>
              </dl>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-5">
            <div className="space-y-2">
              <h3 className="text-sm font-bold text-[var(--text-primary)]">
                Summary Explanation
              </h3>
              <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                {result.explanation}
              </p>
            </div>

            {/* Technical Model Scores & Data Provenance tucked cleanly inside Accordion */}
            <Accordion type="single" collapsible>
              <AccordionItem value="technical-details">
                <AccordionTrigger>
                  <span className="inline-flex items-center gap-2">
                    <Info className="h-4 w-4 text-[#2563EB] shrink-0" />
                    Model output, score breakdown &amp; data provenance
                  </span>
                </AccordionTrigger>
                <AccordionContent className="space-y-4">
                  {result.modelAssessment && (
                    <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] p-3.5 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[var(--text-primary)]">
                          Adaption / AutoScientist Model Layer ({result.modelAssessment.classification})
                        </span>
                        <Badge variant="neutral" className="font-mono text-[10px]">
                          {result.modelAssessment.model_status}
                        </Badge>
                      </div>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 text-xs">
                        <div className="rounded-lg bg-[var(--surface-subtle)] border border-[var(--border-subtle)] p-2.5">
                          <span className="block text-[10px] text-[var(--text-muted)]">Raw ML Output</span>
                          <span className="font-mono font-bold text-[var(--text-primary)]">
                            {result.modelAssessment.raw_ml_score !== null &&
                            result.modelAssessment.raw_ml_score !== undefined
                              ? `${Math.round(result.modelAssessment.raw_ml_score * 100)} / 100`
                              : 'Heuristic Fallback'}
                          </span>
                        </div>
                        <div className="rounded-lg bg-[var(--surface-subtle)] border border-[var(--border-subtle)] p-2.5">
                          <span className="block text-[10px] text-[var(--text-muted)]">Evidence Rules</span>
                          <span className="font-mono font-bold text-[var(--text-primary)]">
                            {result.modelAssessment.heuristic_risk_score} / 100
                          </span>
                        </div>
                        <div className="rounded-lg bg-[var(--surface-subtle)] border border-[var(--border-subtle)] p-2.5">
                          <span className="block text-[10px] text-[var(--text-muted)]">Indicator Index</span>
                          <span className="font-mono font-bold text-[var(--text-primary)]">
                            {result.modelAssessment.composite_risk_score} / 100
                          </span>
                        </div>
                      </div>
                      <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                        {result.modelAssessment.attribution_note}
                      </p>
                    </div>
                  )}

                  {result.verificationBoundaryNote && (
                    <p className="text-xs leading-relaxed text-[var(--text-muted)]">
                      {result.verificationBoundaryNote}
                    </p>
                  )}

                  {result.dataSources && result.dataSources.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-xs font-semibold text-[var(--text-primary)]">
                        Data Sources Checked
                      </p>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {result.dataSources.map((src, i) => (
                          <div
                            key={i}
                            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] p-2.5 text-xs space-y-1"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-[var(--text-primary)]">
                                {src.source_name}
                              </span>
                              <Badge variant="neutral" className="text-[10px]">
                                {src.verification_status.replace(/_/g, ' ')}
                              </Badge>
                            </div>
                            <p className="text-[11px] text-[var(--text-muted)]">
                              {src.freshness} · {formatDate(src.retrieved_at)}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </div>
        </div>
      </Card>

      {/* WATERMELON TABS FOR SALARY REALITY, RECRUITER TRUST & SCAM EVIDENCE */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList aria-label="Job Analysis Breakdown Sections">
          <TabsTrigger value="overview">All Sections</TabsTrigger>
          <TabsTrigger value="salary">Salary Reality Check</TabsTrigger>
          <TabsTrigger value="graph">Recruiter Trust Check</TabsTrigger>
          <TabsTrigger value="evidence">Scam Evidence</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-7">
          <SalaryRealitySection salaryReality={result.salaryReality} />
          <RecruitmentTrustGraphSection trustGraph={result.trustGraph} />
          <ScamEvidenceSection
            scamEvidence={result.scamEvidence}
            jobDescription={result.input.jobDescription}
            highlightedPhrases={result.highlightedPhrases}
          />
        </TabsContent>

        <TabsContent value="salary">
          <SalaryRealitySection salaryReality={result.salaryReality} />
        </TabsContent>

        <TabsContent value="graph">
          <RecruitmentTrustGraphSection trustGraph={result.trustGraph} />
        </TabsContent>

        <TabsContent value="evidence">
          <ScamEvidenceSection
            scamEvidence={result.scamEvidence}
            jobDescription={result.input.jobDescription}
            highlightedPhrases={result.highlightedPhrases}
          />
        </TabsContent>
      </Tabs>

      {/* RECOMMENDED NEXT STEPS */}
      <RecommendedActionsSection
        recommendedActions={result.recommendedActions}
        legacyRecommendations={result.recommendations}
      />
    </section>,
    `${result.input.jobTitle} — Job Analysis Result`
  );
}
