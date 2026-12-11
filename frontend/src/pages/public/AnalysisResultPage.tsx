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
  Database,
  ExternalLink,
  FileSearch,
  Flag,
  Globe,
  Info,
  LayoutDashboard,
  Mail,
  Network,
  RotateCw,
  ScanSearch,
  ShieldAlert,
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
import { RiskBadge } from '@/components/common/RiskBadge';
import { RiskMeter } from '@/components/analysis/RiskMeter';
import { SalaryRealitySection } from '@/components/analysis/SalaryRealitySection';
import { RecruitmentTrustGraphSection } from '@/components/analysis/RecruitmentTrustGraphSection';
import { ScamEvidenceSection } from '@/components/analysis/ScamEvidenceSection';
import { RecommendedActionsSection } from '@/components/analysis/RecommendedActionsSection';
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
        subtitle="Unified AI classification, salary benchmark, trust graph & scam evidence"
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
            Loading Recruitment Intelligence Report...
          </p>
          <p className="text-sm text-[var(--text-muted)]">
            Retrieving analysis modules for <span className="font-mono">{id}</span>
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
  const modelStatusLabel =
    result.modelAssessment?.is_demo_fallback ?? result.isSimulatedDemo
      ? 'Heuristic Fallback Active (Model File Unloaded)'
      : `${result.modelAssessment?.model_name || result.modelName || 'Adaption ML'} Active`;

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
      {/* Top Action Bar */}
      <motion.div
        initial={prefersReduced ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={prefersReduced ? { duration: 0 } : { duration: 0.3 }}
        className="space-y-4 border-b border-[var(--border-subtle)] pb-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <RiskBadge level={result.riskLevel} score={result.riskScore} />
            <Badge
              variant={result.isSimulatedDemo ? 'medium' : 'primary'}
              className="font-mono text-[11px]"
            >
              {modelStatusLabel}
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

      {/* Executive Quick Tiles for All 3 Modules */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <button
          type="button"
          onClick={() => setActiveTab('salary')}
          className="text-left rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 shadow-xs transition-all hover:border-[#2563EB] cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2563EB] dark:text-[#60A5FA]">
              <BadgeDollarSign className="h-4 w-4" />
              Salary Reality Check
            </span>
            <Badge
              variant={
                result.salaryReality?.status === 'Within Expected Range'
                  ? 'low'
                  : result.salaryReality?.status === 'Unusually High'
                  ? 'high'
                  : result.salaryReality?.status === 'Above Typical Range'
                  ? 'primary'
                  : 'neutral'
              }
              className="text-[10px]"
            >
              {result.salaryReality?.status || 'Unavailable'}
            </Badge>
          </div>
          <p className="mt-2 text-xs text-[var(--text-muted)] line-clamp-2">
            {result.salaryReality?.advertised_salary_raw ||
              'Inspect market benchmark comparison and hours-normalized pay'}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('graph')}
          className="text-left rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 shadow-xs transition-all hover:border-[#0F766E] cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0F766E] dark:text-[#2DD4BF]">
              <Network className="h-4 w-4" />
              Recruitment Trust Graph
            </span>
            <Badge
              variant={
                (result.trustGraph?.suspicious_count ?? 0) > 0
                  ? 'high'
                  : (result.trustGraph?.inconsistent_count ?? 0) > 0
                  ? 'medium'
                  : (result.trustGraph?.verified_count ?? 0) > 0 ||
                    (result.trustGraph?.consistent_count ?? 0) > 0
                  ? 'primary'
                  : 'neutral'
              }
              className="text-[10px]"
            >
              {result.trustGraph ? `${result.trustGraph.nodes.length} Entities` : 'Unavailable'}
            </Badge>
          </div>
          <p className="mt-2 text-xs text-[var(--text-muted)] line-clamp-2">
            {result.trustGraph?.summary || 'Interactive employer, email, website & report graph'}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('evidence')}
          className="text-left rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 shadow-xs transition-all hover:border-[#DC2626] cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#DC2626] dark:text-[#F87171]">
              <FileSearch className="h-4 w-4" />
              Scam Evidence Breakdown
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
                : `${result.indicators.length} Signals`}
            </Badge>
          </div>
          <p className="mt-2 text-xs text-[var(--text-muted)] line-clamp-2">
            {result.scamEvidence?.summary || 'Categorized evidence & text highlights'}
          </p>
        </button>
      </div>

      {/* SECTION A — OVERALL ASSESSMENT */}
      <Card className="p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#2563EB] dark:bg-[#2563EB]/15 dark:text-[#60A5FA]">
              <Cpu className="h-4.5 w-4.5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-[var(--text-primary)]">
                Section A — Overall Assessment &amp; Adaption Model Output
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Model classification kept explicitly separate from salary and graph heuristics
              </p>
            </div>
          </div>

          <Badge
            variant={result.predictionLabel === 'Potentially Fraudulent' ? 'high' : 'low'}
            className="text-xs font-bold px-3 py-1"
          >
            Classification: {result.predictionLabel || result.riskLevel}
          </Badge>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-5 space-y-5">
            <RiskMeter
              riskLevel={result.riskLevel}
              riskScore={result.riskScore}
              demoConfidence={result.demoConfidence}
            />

            <div className="border-t border-[var(--border-subtle)] pt-4 space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
                Submitted Opportunity Metadata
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
            <div className="space-y-2.5">
              <h3 className="text-sm font-bold text-[var(--text-primary)]">
                Overall Assessment Narrative
              </h3>
              <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                {result.explanation}
              </p>
            </div>

            {result.modelAssessment && (
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    Adaption / AutoScientist Model Layer
                  </span>
                  <Badge variant="neutral" className="font-mono text-[10px]">
                    {result.modelAssessment.model_status}
                  </Badge>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 text-xs pt-1">
                  <div className="rounded-lg bg-[var(--surface-card)] border border-[var(--border-subtle)] p-2.5">
                    <span className="block text-[10px] text-[var(--text-muted)]">Raw ML Score</span>
                    <span className="font-mono font-bold text-[var(--text-primary)]">
                      {result.modelAssessment.raw_ml_score !== null &&
                      result.modelAssessment.raw_ml_score !== undefined
                        ? `${Math.round(result.modelAssessment.raw_ml_score * 100)} / 100`
                        : 'Demo Fallback'}
                    </span>
                  </div>
                  <div className="rounded-lg bg-[var(--surface-card)] border border-[var(--border-subtle)] p-2.5">
                    <span className="block text-[10px] text-[var(--text-muted)]">Heuristic Rules</span>
                    <span className="font-mono font-bold text-[var(--text-primary)]">
                      {result.modelAssessment.heuristic_risk_score} / 100
                    </span>
                  </div>
                  <div className="rounded-lg bg-[var(--surface-card)] border border-[var(--border-subtle)] p-2.5">
                    <span className="block text-[10px] text-[var(--text-muted)]">Composite Index</span>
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
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-3.5 flex items-start gap-2.5 text-xs text-[var(--text-muted)]">
                <Info className="h-4 w-4 shrink-0 text-[#2563EB] mt-0.5" />
                <span>{result.verificationBoundaryNote}</span>
              </div>
            )}
          </div>
        </div>
      </Card>

      {/* WATERMELON TABS FOR SECTIONS B, C & D */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList aria-label="Recruitment Intelligence Sections">
          <TabsTrigger value="overview">All Modules (B · C · D)</TabsTrigger>
          <TabsTrigger value="salary">Section B · Salary Reality Check</TabsTrigger>
          <TabsTrigger value="graph">Section C · Trust Graph</TabsTrigger>
          <TabsTrigger value="evidence">Section D · Scam Evidence</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-8">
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

      {/* SECTION E — RECOMMENDED ACTION */}
      <RecommendedActionsSection
        recommendedActions={result.recommendedActions}
        legacyRecommendations={result.recommendations}
      />

      {/* DATA SOURCES & PROVENANCE FOOTER */}
      {result.dataSources && result.dataSources.length > 0 && (
        <Card className="p-5 space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
            <Database className="h-4 w-4 text-[#0F766E]" />
            <span>Intelligence Data Sources &amp; Retrieval Freshness</span>
          </div>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {result.dataSources.map((src, i) => (
              <div
                key={i}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-3 text-xs space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-[var(--text-primary)]">
                    {src.source_name}
                  </span>
                  <Badge variant="neutral" className="font-mono text-[10px]">
                    {src.verification_status}
                  </Badge>
                </div>
                <p className="text-[11px] text-[var(--text-muted)]">
                  Freshness: {src.freshness} · Checked: {formatDate(src.retrieved_at)}
                </p>
              </div>
            ))}
          </div>
        </Card>
      )}
    </section>,
    `${result.input.jobTitle} — Recruitment Intelligence Report`
  );
}
