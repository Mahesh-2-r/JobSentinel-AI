import { motion, useReducedMotion } from 'motion/react';
import {
  AlertTriangle,
  BadgeDollarSign,
  CheckCircle2,
  Clock,
  ExternalLink,
  HelpCircle,
  Info,
  TrendingUp,
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/watermelon/accordion';
import type {
  SalaryComparisonStatus,
  SalaryRealityResult,
  SimpleSalaryAssessmentLabel,
} from '@/types/analysis.types';

interface SalaryRealitySectionProps {
  salaryReality?: SalaryRealityResult | null;
}

function getSimpleLabel(result: SalaryRealityResult): SimpleSalaryAssessmentLabel {
  if (result.simple_assessment) return result.simple_assessment;
  switch (result.status) {
    case 'Within Expected Range':
      return 'Within expected range';
    case 'Above Typical Range':
    case 'Unusually High':
      return 'Above expected range';
    case 'Below Typical Range':
      return 'Below expected range';
    default:
      return 'Insufficient market data';
  }
}

function getStatusBadgeMeta(
  status: SalaryComparisonStatus,
  simpleLabel: SimpleSalaryAssessmentLabel
): {
  variant: 'low' | 'primary' | 'medium' | 'high' | 'neutral';
  accentClass: string;
} {
  if (simpleLabel === 'Insufficient market data') {
    return { variant: 'neutral', accentClass: 'text-slate-600 dark:text-slate-400' };
  }
  if (status === 'Unusually High') {
    return { variant: 'high', accentClass: 'text-[#DC2626] dark:text-[#F87171]' };
  }
  if (simpleLabel === 'Above expected range') {
    return { variant: 'primary', accentClass: 'text-[#2563EB] dark:text-[#60A5FA]' };
  }
  if (simpleLabel === 'Below expected range') {
    return { variant: 'medium', accentClass: 'text-[#D97706] dark:text-[#FBBF24]' };
  }
  return { variant: 'low', accentClass: 'text-[#0F766E] dark:text-[#2DD4BF]' };
}

function formatMoney(amount: number | null | undefined, currency?: string | null): string {
  if (amount === null || amount === undefined || Number.isNaN(amount)) return 'Not available';
  const curr = currency || 'USD';
  try {
    return new Intl.NumberFormat(curr === 'INR' ? 'en-IN' : 'en-US', {
      style: 'currency',
      currency: curr,
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `${curr} ${Math.round(amount).toLocaleString()}`;
  }
}

function formatUnitSuffix(unit?: string | null): string {
  switch ((unit || '').toLowerCase()) {
    case 'hourly':
      return '/ hour';
    case 'daily':
      return '/ day';
    case 'weekly':
      return '/ week';
    case 'monthly':
      return '/ month';
    default:
      return '/ year';
  }
}

export function SalaryRealitySection({ salaryReality }: SalaryRealitySectionProps) {
  const prefersReduced = useReducedMotion();

  if (!salaryReality) {
    return (
      <Card className="p-6 space-y-3">
        <div className="flex items-center gap-2.5">
          <BadgeDollarSign className="h-5 w-5 text-[#2563EB]" />
          <h2 className="text-base font-bold text-[var(--text-primary)]">
            Salary Reality Check
          </h2>
        </div>
        <p className="text-sm text-[var(--text-secondary)]">
          Salary benchmark information is not available for this archived scan. Re-scan to
          compare advertised pay against current benchmarks.
        </p>
      </Card>
    );
  }

  const simpleLabel = getSimpleLabel(salaryReality);
  const badgeMeta = getStatusBadgeMeta(salaryReality.status, simpleLabel);
  const bm = salaryReality.benchmark;
  const wh = salaryReality.working_hours_compensation;

  const warningSignals = (
    salaryReality.warning_signals?.length
      ? salaryReality.warning_signals
      : salaryReality.anomaly_indicators
  ).slice(0, 3);

  const marketRangeDisplay = bm
    ? bm.display_period_min != null && bm.display_period_max != null
      ? `${formatMoney(bm.display_period_min, bm.currency)} – ${formatMoney(bm.display_period_max, bm.currency)} ${formatUnitSuffix(bm.display_period_unit)}`
      : `${formatMoney(bm.min_expected, bm.currency)} – ${formatMoney(bm.max_expected, bm.currency)} / year`
    : 'Insufficient market data';

  const explanationText =
    salaryReality.short_explanation || salaryReality.explanation;

  return (
    <motion.div
      initial={prefersReduced ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={prefersReduced ? { duration: 0 } : { duration: 0.25 }}
      className="space-y-5"
    >
      {/* Primary Simple Assessment Card */}
      <Card className="p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
          <div className="flex items-center gap-2.5">
            <BadgeDollarSign className="h-5 w-5 text-[#2563EB] shrink-0" />
            <div>
              <h2 className="text-base sm:text-lg font-bold text-[var(--text-primary)]">
                Salary Reality Check
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Is the salary reasonable for this role?
              </p>
            </div>
          </div>

          <Badge variant={badgeMeta.variant} className="text-xs font-semibold px-3 py-1">
            {simpleLabel === 'Within expected range' && <CheckCircle2 className="h-3.5 w-3.5" />}
            {simpleLabel === 'Above expected range' && <TrendingUp className="h-3.5 w-3.5" />}
            {simpleLabel === 'Insufficient market data' && <HelpCircle className="h-3.5 w-3.5" />}
            {simpleLabel === 'Below expected range' && <AlertTriangle className="h-3.5 w-3.5" />}
            {simpleLabel}
          </Badge>
        </div>

        {/* Clean 2-Column Pay Summary */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Advertised Salary
            </p>
            <p className="mt-1.5 text-lg sm:text-xl font-bold text-[var(--text-primary)]">
              {salaryReality.advertised_salary_raw || 'Not specified'}
            </p>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              {wh?.stated_hours_per_week
                ? `Listed at ${wh.stated_hours_per_week} hrs/week`
                : 'Weekly working hours not specified'}
            </p>
          </div>

          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Estimated Market Range
            </p>
            <p className={`mt-1.5 text-lg sm:text-xl font-bold ${badgeMeta.accentClass}`}>
              {marketRangeDisplay}
            </p>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              {bm
                ? `${bm.role_matched} · ${bm.geography}`
                : 'No comparable role benchmark available'}
            </p>
          </div>
        </div>

        {/* Short Explanation */}
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4">
          <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
            {explanationText}
          </p>
        </div>

        {/* Up to 3 Concise Salary Warnings if Present */}
        {warningSignals.length > 0 && (
          <div className="rounded-xl border border-[var(--status-medium-border)] bg-[var(--status-medium-bg)] p-4 space-y-2">
            <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#B45309] dark:text-[#FBBF24]">
              <AlertTriangle className="h-3.5 w-3.5" />
              Salary Signals to Check
            </p>
            <ul className="space-y-1.5">
              {warningSignals.map((msg, i) => (
                <li
                  key={i}
                  className="text-xs sm:text-sm leading-relaxed text-[var(--text-secondary)]"
                >
                  • {msg}
                </li>
              ))}
            </ul>
          </div>
        )}
      </Card>

      {/* Expandable Methodology, Working-Hours Normalization & Sources */}
      <Accordion type="single" collapsible>
        <AccordionItem value="how-assessed">
          <AccordionTrigger>
            <span className="inline-flex items-center gap-2">
              <Info className="h-4 w-4 text-[#2563EB] shrink-0" />
              How was this salary assessed?
            </span>
          </AccordionTrigger>
          <AccordionContent className="space-y-4">
            {(salaryReality.methodology || bm?.methodology) && (
              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-3.5 space-y-1">
                <p className="text-xs font-semibold text-[var(--text-primary)]">
                  Assessment Methodology
                </p>
                <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                  {salaryReality.methodology || bm?.methodology}
                </p>
              </div>
            )}

            {wh && (
              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] p-3.5 space-y-2">
                <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
                  <Clock className="h-3.5 w-3.5 text-[#2563EB]" />
                  Pay Normalization & Working Hours
                </p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 text-xs">
                  <div>
                    <span className="block text-[var(--text-muted)]">Advertised Annual Total</span>
                    <span className="font-semibold text-[var(--text-primary)]">
                      {wh.annualized_min !== null && wh.annualized_min !== undefined
                        ? wh.annualized_max && wh.annualized_max !== wh.annualized_min
                          ? `${formatMoney(wh.annualized_min, wh.currency)} – ${formatMoney(wh.annualized_max, wh.currency)}`
                          : formatMoney(wh.annualized_min, wh.currency)
                        : '—'}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[var(--text-muted)]">Effective Hourly Rate</span>
                    <span className="font-semibold text-[var(--text-primary)]">
                      {wh.effective_hourly_min !== null && wh.effective_hourly_min !== undefined
                        ? wh.effective_hourly_max &&
                          wh.effective_hourly_max !== wh.effective_hourly_min
                          ? `${formatMoney(wh.effective_hourly_min, wh.currency)} – ${formatMoney(wh.effective_hourly_max, wh.currency)} / hr`
                          : `${formatMoney(wh.effective_hourly_min, wh.currency)} / hr`
                        : 'Not calculated (hours unstated)'}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[var(--text-muted)]">Full-Time Equivalent (40h)</span>
                    <span className="font-semibold text-[var(--text-primary)]">
                      {wh.fte_annualized_min !== null && wh.fte_annualized_min !== undefined
                        ? wh.fte_annualized_max && wh.fte_annualized_max !== wh.fte_annualized_min
                          ? `${formatMoney(wh.fte_annualized_min, wh.currency)} – ${formatMoney(wh.fte_annualized_max, wh.currency)}`
                          : formatMoney(wh.fte_annualized_min, wh.currency)
                        : 'Not applicable'}
                    </span>
                  </div>
                </div>
                {wh.hours_assumption_note && (
                  <p className="text-[11px] text-[var(--text-muted)]">
                    {wh.hours_assumption_note}
                  </p>
                )}
              </div>
            )}

            {salaryReality.missing_inputs.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-[var(--text-primary)]">
                  Missing Context (lowers certainty, does not imply fraud)
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {salaryReality.missing_inputs.map((field) => (
                    <Badge key={field} variant="neutral" className="font-mono text-[11px]">
                      {field.replace(/_/g, ' ')}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {bm && (
              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] p-3.5 space-y-1.5 text-xs">
                <p className="font-semibold text-[var(--text-primary)]">
                  Benchmark Source & Coverage
                </p>
                <p className="text-[var(--text-secondary)]">
                  <span className="font-medium text-[var(--text-primary)]">{bm.source_name}</span>
                  {' · '}
                  Geography: {bm.geography}
                  {' · '}
                  Updated: {bm.collection_date}
                  {bm.sample_size ? ` · Sample: ~${bm.sample_size.toLocaleString()}` : ''}
                </p>
                <p className="text-[var(--text-muted)]">
                  Annual reference range: {formatMoney(bm.min_expected, bm.currency)} (P25) · Median{' '}
                  {formatMoney(bm.median_expected, bm.currency)} · {formatMoney(bm.max_expected, bm.currency)} (P75)
                </p>
                {bm.source_url && (
                  <a
                    href={bm.source_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-[#2563EB] hover:underline"
                  >
                    View official benchmark source
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            )}
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </motion.div>
  );
}
