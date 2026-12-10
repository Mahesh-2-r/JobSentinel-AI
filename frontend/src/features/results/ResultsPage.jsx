import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowLeft,
  BadgeDollarSign,
  Bookmark,
  BrainCircuit,
  Building2,
  CheckCircle2,
  Download,
  ExternalLink,
  FileText,
  Fingerprint,
  Flag,
  Info,
  ScanSearch,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { Button } from '@/components/ui/button';
import { CopyButton } from '@/components/ui/copy';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { RiskBadge, SeverityBadge } from '@/components/common/RiskBadge';
import { EmptyState } from '@/components/common/EmptyState';
import { MagneticButton } from '@/components/motion/MagneticButton';
import {
  AnimatedVerdictGlyph,
  Reveal,
  StaggerGroup,
  StaggerItem,
} from '@/components/motion/MotionPrimitives';
import { RiskGauge } from '@/features/results/components/RiskGauge';
import { BreakdownBarChart } from '@/components/charts/BreakdownBarChart';
import { downloadAnalysisReport } from '@/features/analyze/services/analysisService';
import { getRiskMeta, RISK_COLORS } from '@/domain/opportunity';
import { formatDisplayDate } from '@/lib/formatters';
import { useApp } from '@/app/providers/AppProvider';

const INDICATOR_ICONS = {
  salary_anomaly: BadgeDollarSign,
  recruiter_authenticity: UserCheck,
  company_verification: Building2,
  payment_requirements: ShieldAlert,
  job_description_patterns: FileText,
  personal_info_requests: Fingerprint,
};

export function ResultsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { getAnalysisById, fetchAnalysisById, savedIds, toggleSaveOpportunity } = useApp();

  const cached = getAnalysisById(id);
  const [analysis, setAnalysis] = useState(cached);
  const [isLoadingRemote, setIsLoadingRemote] = useState(!cached);

  useEffect(() => {
    let active = true;
    const local = getAnalysisById(id);
    if (local) {
      setAnalysis(local);
      setIsLoadingRemote(false);
      return () => {
        active = false;
      };
    }

    setIsLoadingRemote(true);
    fetchAnalysisById(id).then((resolved) => {
      if (!active) return;
      setAnalysis(resolved);
      setIsLoadingRemote(false);
    });

    return () => {
      active = false;
    };
  }, [id, getAnalysisById, fetchAnalysisById]);

  if (isLoadingRemote && !analysis) {
    return (
      <DashboardLayout title="Analysis Result" subtitle="Loading security intelligence report">
        <div className="border border-border rounded-lg bg-card p-10 text-center space-y-3">
          <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.16em] text-[var(--brand-primary)]">
            <span className="w-2 h-2 rounded-full bg-[var(--brand-primary)] animate-pulse" />
            <span>Fetching report from backend...</span>
          </div>
          <p className="text-xs text-muted-foreground">
            Retrieving risk indicators and explainability metadata for {id}
          </p>
        </div>
      </DashboardLayout>
    );
  }

  if (!analysis) {
    return (
      <DashboardLayout title="Analysis Result" subtitle="Security intelligence report">
        <EmptyState
          icon={ShieldAlert}
          title="Analysis report not found"
          description="This report ID does not exist in your local workspace history. It may have been deleted."
          actionLabel="View Analysis History"
          onAction={() => navigate('/history')}
          secondaryAction={
            <Button
              asChild
              variant="outline"
              className="rounded-md border-[var(--border-strong)] bg-transparent text-foreground hover:bg-secondary"
            >
              <Link to="/analyze">Analyze New Opportunity</Link>
            </Button>
          }
        />
      </DashboardLayout>
    );
  }

  const isSaved = savedIds.includes(analysis.id);
  const riskMeta = getRiskMeta(analysis.riskScore);
  const rawOriginalUrl = (analysis.input.applicationUrl || analysis.input.companyWebsite || '').trim();
  const originalJobUrl = /^https?:\/\//i.test(rawOriginalUrl) ? rawOriginalUrl : '';
  const indicators = analysis.indicators || [];
  const riskBreakdown = analysis.riskBreakdown || [];
  const explainableReasons = analysis.explainableReasons || [];
  const recommendedActions = analysis.recommendedActions || [];
  const isBackendResult = analysis.engineSource === 'backend-api';

  const getContributionColor = (score, max) => {
    const ratio = max > 0 ? score / max : 0;
    if (ratio >= 0.6) return RISK_COLORS.HIGH;
    if (ratio >= 0.3) return RISK_COLORS.MEDIUM;
    if (score > 0) return 'var(--risk-low)';
    return RISK_COLORS.LOW;
  };

  return (
    <DashboardLayout
      title="Explainable Risk Report"
      subtitle={`Report ID: ${analysis.id} · ${
        isBackendResult
          ? `FastAPI Backend (${analysis.modelStatus || 'active'})`
          : 'Simulated Heuristic Evaluation'
      }`}
    >
      <div className="space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/history"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-[var(--brand-primary)] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Analysis History
          </Link>

          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-card border border-border text-xs text-muted-foreground">
            <span className="font-mono">ID: {analysis.id}</span>
            <CopyButton
              content={analysis.id}
              size="xs"
              variant="ghost"
              className="text-muted-foreground hover:text-[var(--brand-primary)]"
              onCopiedChange={(copied) => {
                if (copied) toast.success('Report ID copied to clipboard.');
              }}
            />
          </div>
        </div>

        {/* Verdict Header Strip */}
        <div className="pb-6 border-b border-border flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <motion.span layoutId={`risk-badge-${analysis.id}`} className="inline-flex">
                <RiskBadge score={analysis.riskScore} level={analysis.riskLevel} size="md" />
              </motion.span>
              <span className="text-xs font-mono text-muted-foreground">
                Analysed {formatDisplayDate(analysis.analyzedAt, true)}
              </span>
            </div>
            <motion.h2
              layoutId={`job-title-${analysis.id}`}
              className="text-2xl sm:text-3xl font-display font-bold text-foreground tracking-tight"
            >
              {analysis.input.jobTitle}
            </motion.h2>
            <p className="text-sm text-muted-foreground">
              {analysis.input.companyName} · {analysis.input.jobType} ({analysis.input.workMode})
              {analysis.input.jobLocation ? ` · ${analysis.input.jobLocation}` : ''}
            </p>
            {originalJobUrl && (
              <a
                href={originalJobUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-mono text-[var(--brand-primary)] hover:text-[var(--brand-secondary)] hover:underline pt-0.5"
              >
                <span>Original Posting URL</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Button
              variant={isSaved ? 'secondary' : 'outline'}
              onClick={() => toggleSaveOpportunity(analysis.id)}
              className={
                isSaved
                  ? 'rounded-md bg-secondary text-[var(--brand-primary)] border border-[var(--brand-primary)]/50'
                  : 'rounded-md border-[var(--border-strong)] bg-card text-muted-foreground hover:text-foreground hover:bg-secondary'
              }
            >
              <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-current text-[var(--brand-primary)]' : ''}`} />
              {isSaved ? 'Saved' : 'Save Job'}
            </Button>
            <Button
              asChild
              variant="outline"
              className="rounded-md border-[var(--risk-high-border)] bg-card hover:bg-[var(--risk-high-bg)] text-[var(--risk-high)]"
            >
              <Link to={`/report?from=${analysis.id}`}>
                <Flag className="w-4 h-4" />
                Report Scam
              </Link>
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                downloadAnalysisReport(analysis);
                toast.success('Report downloaded.');
              }}
              className="rounded-md bg-card hover:bg-secondary text-foreground border-[var(--border-strong)]"
            >
              <Download className="w-4 h-4" />
              Download Report
            </Button>
            <MagneticButton strength={0.14}>
              <Button
                asChild
                className="rounded-md bg-[var(--cta-bg)] hover:bg-[var(--cta-hover)] text-[var(--cta-text)] font-semibold"
              >
                <Link to="/analyze">
                  <ScanSearch className="w-4 h-4" />
                  Analyze Another
                </Link>
              </Button>
            </MagneticButton>
          </div>
        </div>

        {/* Risk Gauge + Explainable Reasoning & Contribution Breakdown */}
        <div className="grid grid-cols-1 lg:grid-cols-12 border border-border rounded-lg bg-card divide-y lg:divide-y-0 lg:divide-x divide-border">
          <div className="lg:col-span-4 p-6 sm:p-7 flex flex-col items-center justify-between gap-6">
            <div className="w-full">
              <h3 className="text-sm font-semibold text-foreground">Overall Risk Gauge</h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                {isBackendResult
                  ? `FastAPI risk index (${analysis.modelName || 'heuristic'})`
                  : 'Simulated heuristic score (0–100)'}
              </p>
            </div>

            <div className="my-2">
              <RiskGauge score={analysis.riskScore} />
            </div>

            <div
              className={`w-full p-3.5 rounded-md border text-xs leading-relaxed flex items-start gap-2.5 ${riskMeta.bgClass} ${riskMeta.borderClass} ${riskMeta.textClass}`}
            >
              <AnimatedVerdictGlyph
                variant={analysis.riskScore < 31 ? 'safe' : 'warn'}
                className="w-4 h-4 shrink-0 mt-0.5"
              />
              <span>{riskMeta.summary}</span>
            </div>
          </div>

          <div className="lg:col-span-8 divide-y divide-border">
            <div className="p-6 sm:p-7">
              <div className="flex items-center gap-2.5 mb-4">
                <BrainCircuit className="w-4 h-4 text-[var(--brand-primary)]" />
                <div>
                  <h3 className="text-base font-display font-semibold text-foreground">
                    Why did ScamShield AI give this score?
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Expand each factor to inspect how it influenced the total score
                  </p>
                </div>
              </div>

              <Accordion
                type="single"
                collapsible
                defaultValue="reason-0"
                className="divide-y divide-border border-t border-b border-border"
              >
                {analysis.explainableReasons.map((reason, idx) => (
                  <AccordionItem key={idx} value={`reason-${idx}`} className="border-none px-1">
                    <AccordionTrigger className="hover:no-underline py-3.5 text-left text-xs sm:text-sm font-medium text-foreground">
                      <span className="flex items-center gap-3">
                        <span className="font-mono text-[11px] text-[var(--brand-secondary)] shrink-0">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <span className="line-clamp-1">{reason}</span>
                      </span>
                    </AccordionTrigger>
                    <AccordionContent className="text-xs text-muted-foreground leading-relaxed pb-4 pl-7">
                      {reason}
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </div>

            <div className="p-6 sm:p-7 space-y-5">
              <div>
                <h3 className="text-sm font-semibold text-foreground">
                  Risk Contribution Breakdown
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Score impact across compensation, recruiter, payment, description, and PII checks
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3">
                {analysis.riskBreakdown.map((item) => {
                  const pct = item.max > 0 ? Math.round((item.score / item.max) * 100) : 0;
                  const barColor = getContributionColor(item.score, item.max);
                  return (
                    <div key={item.category} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-muted-foreground">{item.category}</span>
                        <span className="font-mono text-foreground">
                          +{item.score}/{item.max} pts
                        </span>
                      </div>
                      <div className="h-1 bg-secondary overflow-hidden rounded-full">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${pct}%` }}
                          transition={{ duration: 0.55, ease: 'easeOut' }}
                          className="h-full rounded-full"
                          style={{ backgroundColor: barColor }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <BreakdownBarChart breakdown={analysis.riskBreakdown} />
            </div>
          </div>
        </div>

        {/* 6 Indicator Matrix */}
        <Reveal className="space-y-4">
          <div>
            <h3 className="text-base font-display font-semibold text-foreground">
              Indicator Breakdown Matrix
            </h3>
            <p className="text-xs text-muted-foreground">
              Status, severity, submitted evidence, and recommended action per detection pillar
            </p>
          </div>

          {indicators.length === 0 ? (
            <div className="border border-[var(--risk-low-border)] rounded-lg bg-card p-6 flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-[var(--risk-low)] shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h4 className="text-sm font-semibold text-foreground">
                  No Suspicious Patterns Triggered
                </h4>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {analysis.verificationBoundaryNote ||
                    'No automated fraud warning signs were matched in the submitted text or metadata, though independent verification is still recommended.'}
                </p>
              </div>
            </div>
          ) : (
            <StaggerGroup className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 border border-border rounded-lg bg-card shadow-[var(--shadow-card)] overflow-hidden">
              {indicators.map((ind) => {
              const Icon = INDICATOR_ICONS[ind.categoryId || ind.id] || ShieldCheck;
              const isHigh = ind.severity === 'High';
              const isMed = ind.severity === 'Medium';
              const iconColor = isHigh
                ? 'text-[var(--risk-high)]'
                : isMed
                ? 'text-[var(--risk-medium)]'
                : 'text-[var(--risk-low)]';

              return (
                <StaggerItem
                  key={ind.id}
                  className="p-6 border-b border-r border-border flex flex-col justify-between gap-5 hover:bg-secondary/50 transition-all duration-200 hover:-translate-y-0.5"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <Icon className={`w-4 h-4 shrink-0 ${iconColor}`} />
                        <div>
                          <h4 className="text-sm font-semibold text-foreground">{ind.title}</h4>
                          <p className="text-xs text-muted-foreground">{ind.status}</p>
                        </div>
                      </div>
                      <SeverityBadge severity={ind.severity} />
                    </div>

                    <p className="text-xs text-muted-foreground leading-relaxed">{ind.explanation}</p>
                  </div>

                  <div className="space-y-3 pt-3 border-t border-border">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="block text-[10px] font-mono uppercase tracking-wider text-[var(--text-subtle)] mb-0.5">
                          Evidence
                        </span>
                        <p className="text-xs text-foreground break-words">{ind.evidence}</p>
                      </div>
                      <CopyButton
                        content={ind.evidence}
                        size="xs"
                        variant="ghost"
                        className="text-muted-foreground hover:text-[var(--brand-primary)] shrink-0"
                        onCopiedChange={(copied) => {
                          if (copied) toast.success('Evidence copied.');
                        }}
                      />
                    </div>
                    <div className="border-l-2 border-[var(--brand-primary)]/50 pl-3 py-0.5">
                      <span className="block text-[10px] font-mono uppercase tracking-wider text-[var(--brand-primary)] mb-0.5">
                        Recommendation
                      </span>
                      <p className="text-[11px] text-muted-foreground leading-relaxed">
                        {ind.recommendedAction}
                      </p>
                    </div>
                  </div>
                </StaggerItem>
              );
            })}
            </StaggerGroup>
          )}
        </Reveal>

        {/* Safety Recommendations + Disclaimer */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 border border-border rounded-lg bg-card p-6">
            <div className="mb-4 pb-3 border-b border-border">
              <h3 className="text-sm font-semibold text-foreground">Safety Recommendations</h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Verification steps before sharing documents or accepting an offer
              </p>
            </div>
            <ul className="space-y-3">
              {analysis.recommendedActions.map((action, idx) => (
                <li key={idx} className="flex items-start gap-2.5 text-sm text-muted-foreground">
                  <CheckCircle2 className="w-4 h-4 text-[var(--brand-primary)] shrink-0 mt-0.5" />
                  <span>{action}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-5 rounded-lg p-6 bg-[var(--risk-medium)]/[0.08] border border-[var(--risk-medium-border)] flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-[var(--risk-medium)]">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <h3 className="text-sm font-semibold">Indicative Assessment Disclaimer</h3>
              </div>
              <p className="text-sm text-foreground/90 leading-relaxed">
                This score is an indicative heuristic signal—not definitive proof of fraud or
                legitimacy. Always independently verify employers and recruiters before sharing
                personal documents.
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs text-[var(--risk-medium)]/85 pt-3 border-t border-[var(--risk-medium)]/20">
              <Info className="w-4 h-4 shrink-0" />
              <span>
                {isBackendResult
                  ? `FastAPI Engine · Storage: ${analysis.storageMode || 'in_memory'}`
                  : 'Simulated Demo Engine · Results stored locally'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
