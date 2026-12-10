import React from 'react';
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
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { RiskBadge, SeverityBadge } from '../../components/shared/RiskBadge';
import { EmptyState } from '../../components/shared/EmptyState';
import { MagneticButton } from '../../components/motion/MagneticButton';
import { RiskGauge } from '../../components/analysis/RiskGauge';
import { BreakdownBarChart } from '../../components/charts/BreakdownBarChart';
import { downloadAnalysisReport } from '../../services/analysis/analysisService';
import { getRiskMeta, RISK_COLORS } from '../../models/opportunity';
import { formatDisplayDate } from '../../utils/formatters';
import { useApp } from '../../context/AppContext';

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
  const { getAnalysisById, savedIds, toggleSaveOpportunity } = useApp();

  const analysis = getAnalysisById(id);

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
              className="rounded-md border-[#8F9FA6]/25 bg-transparent text-[#F2F6F5] hover:bg-[#141B22]"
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

  const getContributionColor = (score, max) => {
    const ratio = max > 0 ? score / max : 0;
    if (ratio >= 0.6) return RISK_COLORS.HIGH;
    if (ratio >= 0.3) return RISK_COLORS.MEDIUM;
    if (score > 0) return '#2EF2B8';
    return RISK_COLORS.LOW;
  };

  return (
    <DashboardLayout
      title="Explainable Risk Report"
      subtitle={`Report ID: ${analysis.id} · Simulated Heuristic Evaluation`}
    >
      <div className="space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/history"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#8F9FA6] hover:text-[#2EF2B8] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Analysis History
          </Link>

          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-[#0E1318] border border-[#8F9FA6]/20 text-xs text-[#8F9FA6]">
            <span className="font-mono">ID: {analysis.id}</span>
            <CopyButton
              content={analysis.id}
              size="xs"
              variant="ghost"
              className="text-[#8F9FA6] hover:text-[#2EF2B8]"
              onCopiedChange={(copied) => {
                if (copied) toast.success('Report ID copied to clipboard.');
              }}
            />
          </div>
        </div>

        {/* Verdict Header Strip */}
        <div className="pb-6 border-b border-[#8F9FA6]/16 flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <RiskBadge score={analysis.riskScore} level={analysis.riskLevel} size="md" />
              <span className="text-xs font-mono text-[#8F9FA6]">
                Analysed {formatDisplayDate(analysis.analyzedAt, true)}
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-display font-bold text-[#F2F6F5] tracking-tight">
              {analysis.input.jobTitle}
            </h2>
            <p className="text-sm text-[#8F9FA6]">
              {analysis.input.companyName} · {analysis.input.jobType} ({analysis.input.workMode})
              {analysis.input.jobLocation ? ` · ${analysis.input.jobLocation}` : ''}
            </p>
            {originalJobUrl && (
              <a
                href={originalJobUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-mono text-[#2EF2B8] hover:text-[#C8FF3D] hover:underline pt-0.5"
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
                  ? 'rounded-md bg-[#141B22] text-[#2EF2B8] border border-[#2EF2B8]/50'
                  : 'rounded-md border-[#8F9FA6]/25 bg-[#0E1318] text-[#8F9FA6] hover:text-[#F2F6F5] hover:bg-[#141B22]'
              }
            >
              <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-current text-[#2EF2B8]' : ''}`} />
              {isSaved ? 'Saved' : 'Save Job'}
            </Button>
            <Button
              asChild
              variant="outline"
              className="rounded-md border-[#FF4D6A]/35 bg-[#0E1318] hover:bg-[#FF4D6A]/12 text-[#FF4D6A]"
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
              className="rounded-md bg-[#0E1318] hover:bg-[#141B22] text-[#F2F6F5] border-[#8F9FA6]/25"
            >
              <Download className="w-4 h-4" />
              Download Report
            </Button>
            <MagneticButton strength={0.14}>
              <Button
                asChild
                className="rounded-md bg-[#C8FF3D] hover:bg-[#2EF2B8] text-[#080B0E] font-semibold"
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
        <div className="grid grid-cols-1 lg:grid-cols-12 border border-[#8F9FA6]/16 rounded-lg bg-[#0E1318] divide-y lg:divide-y-0 lg:divide-x divide-[#8F9FA6]/14">
          <div className="lg:col-span-4 p-6 sm:p-7 flex flex-col items-center justify-between gap-6">
            <div className="w-full">
              <h3 className="text-sm font-semibold text-[#F2F6F5]">Overall Risk Gauge</h3>
              <p className="text-xs text-[#8F9FA6] mt-0.5">
                Simulated heuristic score (0–100)
              </p>
            </div>

            <div className="my-2">
              <RiskGauge score={analysis.riskScore} />
            </div>

            <div
              className={`w-full p-3.5 rounded-md border text-xs leading-relaxed ${riskMeta.bgClass} ${riskMeta.borderClass} ${riskMeta.textClass}`}
            >
              {riskMeta.summary}
            </div>
          </div>

          <div className="lg:col-span-8 divide-y divide-[#8F9FA6]/14">
            <div className="p-6 sm:p-7">
              <div className="flex items-center gap-2.5 mb-4">
                <BrainCircuit className="w-4 h-4 text-[#2EF2B8]" />
                <div>
                  <h3 className="text-base font-display font-semibold text-[#F2F6F5]">
                    Why did ScamShield AI give this score?
                  </h3>
                  <p className="text-xs text-[#8F9FA6]">
                    Expand each factor to inspect how it influenced the total score
                  </p>
                </div>
              </div>

              <Accordion
                type="single"
                collapsible
                defaultValue="reason-0"
                className="divide-y divide-[#8F9FA6]/14 border-t border-b border-[#8F9FA6]/14"
              >
                {analysis.explainableReasons.map((reason, idx) => (
                  <AccordionItem key={idx} value={`reason-${idx}`} className="border-none px-1">
                    <AccordionTrigger className="hover:no-underline py-3.5 text-left text-xs sm:text-sm font-medium text-[#F2F6F5]">
                      <span className="flex items-center gap-3">
                        <span className="font-mono text-[11px] text-[#C8FF3D] shrink-0">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <span className="line-clamp-1">{reason}</span>
                      </span>
                    </AccordionTrigger>
                    <AccordionContent className="text-xs text-[#8F9FA6] leading-relaxed pb-4 pl-7">
                      {reason}
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </div>

            <div className="p-6 sm:p-7 space-y-5">
              <div>
                <h3 className="text-sm font-semibold text-[#F2F6F5]">
                  Risk Contribution Breakdown
                </h3>
                <p className="text-xs text-[#8F9FA6] mt-0.5">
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
                        <span className="text-[#8F9FA6]">{item.category}</span>
                        <span className="font-mono text-[#F2F6F5]">
                          +{item.score}/{item.max} pts
                        </span>
                      </div>
                      <div className="h-1 bg-[#141B22] overflow-hidden rounded-full">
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
        <div className="space-y-4">
          <div>
            <h3 className="text-base font-display font-semibold text-[#F2F6F5]">
              Indicator Breakdown Matrix
            </h3>
            <p className="text-xs text-[#8F9FA6]">
              Status, severity, submitted evidence, and recommended action per detection pillar
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 border border-[#8F9FA6]/16 rounded-lg bg-[#0E1318] overflow-hidden">
            {analysis.indicators.map((ind) => {
              const Icon = INDICATOR_ICONS[ind.id] || ShieldCheck;
              const isHigh = ind.severity === 'High';
              const isMed = ind.severity === 'Medium';
              const iconColor = isHigh
                ? 'text-[#FF4D6A]'
                : isMed
                ? 'text-[#F5A623]'
                : 'text-[#2EF2B8]';

              return (
                <div
                  key={ind.id}
                  className="p-6 border-b border-r border-[#8F9FA6]/14 flex flex-col justify-between gap-5"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <Icon className={`w-4 h-4 shrink-0 ${iconColor}`} />
                        <div>
                          <h4 className="text-sm font-semibold text-[#F2F6F5]">{ind.title}</h4>
                          <p className="text-xs text-[#8F9FA6]">{ind.status}</p>
                        </div>
                      </div>
                      <SeverityBadge severity={ind.severity} />
                    </div>

                    <p className="text-xs text-[#8F9FA6] leading-relaxed">{ind.explanation}</p>
                  </div>

                  <div className="space-y-3 pt-3 border-t border-[#8F9FA6]/14">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="block text-[10px] font-mono uppercase tracking-wider text-[#586972] mb-0.5">
                          Evidence
                        </span>
                        <p className="text-xs text-[#F2F6F5] break-words">{ind.evidence}</p>
                      </div>
                      <CopyButton
                        content={ind.evidence}
                        size="xs"
                        variant="ghost"
                        className="text-[#8F9FA6] hover:text-[#2EF2B8] shrink-0"
                        onCopiedChange={(copied) => {
                          if (copied) toast.success('Evidence copied.');
                        }}
                      />
                    </div>
                    <div className="border-l-2 border-[#2EF2B8]/50 pl-3 py-0.5">
                      <span className="block text-[10px] font-mono uppercase tracking-wider text-[#2EF2B8] mb-0.5">
                        Recommendation
                      </span>
                      <p className="text-[11px] text-[#8F9FA6] leading-relaxed">
                        {ind.recommendedAction}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Safety Recommendations + Disclaimer */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 border border-[#8F9FA6]/16 rounded-lg bg-[#0E1318] p-6">
            <div className="mb-4 pb-3 border-b border-[#8F9FA6]/14">
              <h3 className="text-sm font-semibold text-[#F2F6F5]">Safety Recommendations</h3>
              <p className="text-xs text-[#8F9FA6] mt-0.5">
                Verification steps before sharing documents or accepting an offer
              </p>
            </div>
            <ul className="space-y-3">
              {analysis.recommendedActions.map((action, idx) => (
                <li key={idx} className="flex items-start gap-2.5 text-sm text-[#8F9FA6]">
                  <CheckCircle2 className="w-4 h-4 text-[#2EF2B8] shrink-0 mt-0.5" />
                  <span>{action}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-5 rounded-lg p-6 bg-[#F5A623]/[0.08] border border-[#F5A623]/35 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-[#F5A623]">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <h3 className="text-sm font-semibold">Indicative Assessment Disclaimer</h3>
              </div>
              <p className="text-sm text-[#F2F6F5]/90 leading-relaxed">
                This score is an indicative heuristic signal—not definitive proof of fraud or
                legitimacy. Always independently verify employers and recruiters before sharing
                personal documents.
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs text-[#F5A623]/85 pt-3 border-t border-[#F5A623]/20">
              <Info className="w-4 h-4 shrink-0" />
              <span>Simulated Demo Engine · Results stored locally</span>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
