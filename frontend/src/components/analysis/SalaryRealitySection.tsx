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
import type {
  SalaryComparisonStatus,
  SalaryRealityResult,
} from '@/types/analysis.types';

interface SalaryRealitySectionProps {
  salaryReality?: SalaryRealityResult | null;
}

function getStatusBadgeMeta(status: SalaryComparisonStatus): {
  variant: 'low' | 'primary' | 'medium' | 'high' | 'neutral';
  accentColor: string;
} {
  switch (status) {
    case 'Within Expected Range':
      return { variant: 'low', accentColor: '#0F766E' };
    case 'Above Typical Range':
      return { variant: 'primary', accentColor: '#2563EB' };
    case 'Unusually High':
      return { variant: 'high', accentColor: '#DC2626' };
    case 'Below Typical Range':
      return { variant: 'medium', accentColor: '#D97706' };
    default:
      return { variant: 'neutral', accentColor: '#64748B' };
  }
}

function formatMoney(amount: number | null | undefined, currency?: string | null): string {
  if (amount === null || amount === undefined || Number.isNaN(amount)) return '—';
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

export function SalaryRealitySection({ salaryReality }: SalaryRealitySectionProps) {
  const prefersReduced = useReducedMotion();

  if (!salaryReality) {
    return (
      <Card className="p-6 space-y-3">
        <div className="flex items-center gap-2.5">
          <BadgeDollarSign className="h-5 w-5 text-[#2563EB]" />
          <h2 className="text-base font-bold text-[var(--text-primary)]">
            Section B — Salary Reality Check
          </h2>
        </div>
        <p className="text-sm text-[var(--text-secondary)]">
          Salary benchmark metadata is not available for this archived record. Re-scan the
          posting to run the updated Salary Reality Check module.
        </p>
      </Card>
    );
  }

  const badgeMeta = getStatusBadgeMeta(salaryReality.status);
  const bm = salaryReality.benchmark;
  const wh = salaryReality.working_hours_compensation;

  const offeredMidAnnual =
    wh && wh.annualized_min !== null && wh.annualized_min !== undefined
      ? ((wh.annualized_min + (wh.annualized_max ?? wh.annualized_min)) / 2)
      : null;

  const scaleMax = bm
    ? Math.max(bm.upper_plausible * 1.25, offeredMidAnnual ? offeredMidAnnual * 1.08 : 0, 1)
    : 1;

  const pct = (val: number) => `${Math.max(0, Math.min(100, (val / scaleMax) * 100)).toFixed(1)}%`;

  return (
    <motion.div
      initial={prefersReduced ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={prefersReduced ? { duration: 0 } : { duration: 0.25 }}
      className="space-y-6"
    >
      <Card className="p-6 space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#2563EB] dark:bg-[#2563EB]/15 dark:text-[#60A5FA]">
                <BadgeDollarSign className="h-4.5 w-4.5" aria-hidden="true" />
              </div>
              <h2 className="text-base sm:text-lg font-bold text-[var(--text-primary)]">
                Salary Reality Check
              </h2>
            </div>
            <p className="text-xs text-[var(--text-muted)]">
              Role-matched benchmark comparison and hours-normalized compensation check
            </p>
          </div>

          <Badge variant={badgeMeta.variant} className="text-xs font-semibold px-3 py-1">
            {salaryReality.status}
          </Badge>
        </div>

        {/* Summary Metrics Grid */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-4 space-y-1">
            <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
              Advertised Pay
            </span>
            <p className="text-base font-bold text-[var(--text-primary)] break-words">
              {salaryReality.advertised_salary_raw || 'Not disclosed'}
            </p>
            <p className="text-xs text-[var(--text-muted)]">
              {salaryReality.parsed_currency && salaryReality.parsed_period
                ? `${salaryReality.parsed_currency} · ${salaryReality.parsed_period}`
                : 'Currency or period unspecified'}
            </p>
          </div>

          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-4 space-y-1">
            <span className="inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
              <Clock className="h-3 w-3" aria-hidden="true" />
              Hours-Adjusted Equivalent
            </span>
            {wh ? (
              <>
                <p className="text-base font-bold text-[var(--text-primary)]">
                  {formatMoney(wh.annualized_min, wh.currency)}
                  {wh.annualized_max && wh.annualized_max !== wh.annualized_min
                    ? ` – ${formatMoney(wh.annualized_max, wh.currency)}`
                    : ''}
                  <span className="text-xs font-normal text-[var(--text-muted)]"> / yr</span>
                </p>
                <p className="text-xs text-[var(--text-muted)]">
                  ~{formatMoney(wh.effective_hourly_min, wh.currency)}/hr ({wh.assumed_hours_per_week}h/wk,{' '}
                  {wh.hours_source.replace(/_/g, ' ')})
                </p>
              </>
            ) : (
              <p className="text-sm font-medium text-[var(--text-muted)]">Unavailable</p>
            )}
          </div>

          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-4 space-y-1">
            <span className="inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
              <TrendingUp className="h-3 w-3" aria-hidden="true" />
              Market Benchmark (P25–P75)
            </span>
            {bm ? (
              <>
                <p className="text-base font-bold text-[#0F766E] dark:text-[#2DD4BF]">
                  {formatMoney(bm.min_expected, bm.currency)} –{' '}
                  {formatMoney(bm.max_expected, bm.currency)}
                </p>
                <p className="text-xs text-[var(--text-muted)]">
                  Median {formatMoney(bm.median_expected, bm.currency)} · {bm.geography} ({bm.experience_tier})
                </p>
              </>
            ) : (
              <>
                <p className="text-sm font-semibold text-[var(--text-secondary)]">
                  Insufficient Benchmark Data
                </p>
                <p className="text-xs text-[var(--text-muted)]">
                  No fabricated range inserted
                </p>
              </>
            )}
          </div>
        </div>

        {/* Visual Benchmark Distribution Bar */}
        {bm && offeredMidAnnual !== null && (
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-[var(--text-primary)]">
                Matched Benchmark: {bm.role_matched}
              </span>
              <span className="font-mono text-[var(--text-muted)]">
                90th percentile ceiling: {formatMoney(bm.upper_plausible, bm.currency)}/yr
              </span>
            </div>

            <div className="relative h-8 flex items-center">
              <div className="h-2.5 w-full rounded-full bg-[var(--surface-muted)] relative overflow-hidden">
                {/* Typical P25-P75 band */}
                <div
                  className="absolute top-0 bottom-0 rounded-full bg-[#0F766E]/30 dark:bg-[#2DD4BF]/30"
                  style={{
                    left: pct(bm.min_expected),
                    width: `calc(${pct(bm.max_expected)} - ${pct(bm.min_expected)})`,
                  }}
                />
                {/* Median tick */}
                <div
                  className="absolute top-0 bottom-0 w-0.5 bg-[#0F766E] dark:bg-[#2DD4BF]"
                  style={{ left: pct(bm.median_expected) }}
                />
              </div>

              {/* Offered Compensation Dot */}
              <div
                title={`Advertised annualized: ${formatMoney(offeredMidAnnual, bm.currency)}`}
                style={{ left: pct(offeredMidAnnual) }}
                className="absolute -translate-x-1/2 flex flex-col items-center"
              >
                <span
                  className="h-4 w-4 rounded-full border-2 border-white shadow-md"
                  style={{ backgroundColor: badgeMeta.accentColor }}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-[var(--text-muted)]">
              <span>P25: {formatMoney(bm.min_expected, bm.currency)}</span>
              <span>Median: {formatMoney(bm.median_expected, bm.currency)}</span>
              <span>P75: {formatMoney(bm.max_expected, bm.currency)}</span>
              <span>P90: {formatMoney(bm.upper_plausible, bm.currency)}</span>
            </div>
          </div>
        )}

        {/* Explanation */}
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-4 flex items-start gap-3">
          {salaryReality.status === 'Within Expected Range' ? (
            <CheckCircle2 className="h-4.5 w-4.5 text-[#0F766E] shrink-0 mt-0.5" />
          ) : salaryReality.status === 'Insufficient Benchmark Data' ? (
            <HelpCircle className="h-4.5 w-4.5 text-[#64748B] shrink-0 mt-0.5" />
          ) : (
            <Info className="h-4.5 w-4.5 text-[#2563EB] shrink-0 mt-0.5" />
          )}
          <p className="text-xs sm:text-sm leading-relaxed text-[var(--text-secondary)]">
            {salaryReality.explanation}
          </p>
        </div>

        {/* Anomaly Indicators */}
        {salaryReality.anomaly_indicators.length > 0 && (
          <div className="space-y-2">
            <h3 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Salary Notes &amp; Anomalies
            </h3>
            <ul className="space-y-2">
              {salaryReality.anomaly_indicators.map((note, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2.5 rounded-lg border border-[var(--status-medium-border)] bg-[var(--status-medium-bg)] px-3.5 py-2.5 text-xs sm:text-sm text-[var(--text-primary)]"
                >
                  <AlertTriangle className="h-4 w-4 text-[#D97706] shrink-0 mt-0.5" />
                  <span>{note}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Missing Inputs + Provenance */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 border-t border-[var(--border-subtle)] pt-4">
          <div className="space-y-2">
            <h3 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Missing Optional Salary Context
            </h3>
            {salaryReality.missing_inputs.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {salaryReality.missing_inputs.map((field) => (
                  <Badge key={field} variant="neutral" className="font-mono text-[10px]">
                    {field.replace(/_/g, ' ')}
                  </Badge>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[#0F766E] dark:text-[#2DD4BF]">
                All primary compensation inputs supplied.
              </p>
            )}
          </div>

          <div className="space-y-2">
            <h3 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Benchmark Provenance
            </h3>
            {bm ? (
              <div className="text-xs text-[var(--text-secondary)] space-y-1">
                <p className="font-semibold text-[var(--text-primary)]">{bm.source_name}</p>
                <p>
                  Collected: {bm.collection_date}
                  {bm.sample_size ? ` · Sample size: ~${bm.sample_size.toLocaleString()}` : ''}
                </p>
                {bm.source_url && (
                  <a
                    href={bm.source_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-[#2563EB] hover:underline"
                  >
                    Inspect reference source <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            ) : (
              <p className="text-xs text-[var(--text-muted)]">
                Curated BLS OEWS &amp; regional compensation catalog checked; no matching entry claimed.
              </p>
            )}
          </div>
        </div>
      </Card>
    </motion.div>
  );
}

