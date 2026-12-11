import { useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  AlertTriangle,
  FileSearch,
  HelpCircle,
  Info,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/watermelon/accordion';
import { HighlightedDescription } from '@/components/analysis/HighlightedDescription';
import type {
  EvidenceItem,
  EvidenceSeverity,
  EvidenceSignalType,
  HighlightedPhrase,
  ScamEvidenceBreakdownResult,
} from '@/types/analysis.types';

interface ScamEvidenceSectionProps {
  scamEvidence?: ScamEvidenceBreakdownResult | null;
  jobDescription?: string;
  highlightedPhrases: HighlightedPhrase[];
}

type SignalFilter = 'all' | EvidenceSignalType;

function getSeverityBadgeVariant(
  severity: EvidenceSeverity
): 'high' | 'medium' | 'primary' | 'low' | 'neutral' {
  if (severity === 'Critical' || severity === 'High') return 'high';
  if (severity === 'Medium') return 'medium';
  if (severity === 'Low') return 'primary';
  return 'neutral';
}

function getSignalBadgeLabel(sig: EvidenceSignalType): {
  label: string;
  variant: 'high' | 'medium' | 'neutral' | 'primary';
} {
  switch (sig) {
    case 'direct_evidence':
      return { label: 'Direct Evidence', variant: 'high' };
    case 'suspicious_indicator':
      return { label: 'Suspicious Indicator', variant: 'medium' };
    case 'unverified_information':
      return { label: 'Unverified Information', variant: 'primary' };
    case 'missing_information':
      return { label: 'Missing Information', variant: 'neutral' };
  }
}

export function ScamEvidenceSection({
  scamEvidence,
  jobDescription,
  highlightedPhrases,
}: ScamEvidenceSectionProps) {
  const prefersReduced = useReducedMotion();
  const [filter, setFilter] = useState<SignalFilter>('all');

  const groupedByCategory = useMemo(() => {
    if (!scamEvidence) return [] as Array<[string, EvidenceItem[]]>;
    const filtered =
      filter === 'all'
        ? scamEvidence.items
        : scamEvidence.items.filter((item) => item.signal_type === filter);

    const groups = new Map<string, EvidenceItem[]>();
    for (const item of filtered) {
      const list = groups.get(item.category) ?? [];
      list.push(item);
      groups.set(item.category, list);
    }
    return Array.from(groups.entries());
  }, [scamEvidence, filter]);

  return (
    <motion.div
      initial={prefersReduced ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={prefersReduced ? { duration: 0 } : { duration: 0.25 }}
      className="space-y-6"
    >
      <Card className="p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FEF2F2] text-[#DC2626] dark:bg-[#DC2626]/20 dark:text-[#F87171]">
                <FileSearch className="h-4.5 w-4.5" aria-hidden="true" />
              </div>
              <h2 className="text-base sm:text-lg font-bold text-[var(--text-primary)]">
                Scam Evidence Breakdown
              </h2>
            </div>
            <p className="text-xs text-[var(--text-muted)]">
              Explainable signals distinguishing verified scam patterns from unverified or missing employer data
            </p>
          </div>
        </div>

        {!scamEvidence ? (
          <p className="text-sm text-[var(--text-secondary)]">
            Detailed 7-category evidence breakdown is unavailable for this legacy scan record.
          </p>
        ) : (
          <>
            <p className="text-xs sm:text-sm leading-relaxed text-[var(--text-secondary)]">
              {scamEvidence.summary}
            </p>

            {/* Filter Pills */}
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { id: 'all', label: `All Findings (${scamEvidence.items.length})` },
                  {
                    id: 'direct_evidence',
                    label: `Direct Evidence (${scamEvidence.direct_evidence_count})`,
                  },
                  {
                    id: 'suspicious_indicator',
                    label: `Suspicious Indicators (${scamEvidence.suspicious_indicator_count})`,
                  },
                  {
                    id: 'unverified_information',
                    label: `Unverified (${scamEvidence.unverified_info_count})`,
                  },
                  {
                    id: 'missing_information',
                    label: `Missing Info (${scamEvidence.missing_info_count})`,
                  },
                ] as const
              ).map((pill) => {
                const active = filter === pill.id;
                return (
                  <button
                    key={pill.id}
                    type="button"
                    onClick={() => setFilter(pill.id)}
                    aria-pressed={active}
                    className={`min-h-8 rounded-full border px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'border-[#2563EB] bg-[#2563EB] text-white'
                        : 'border-[var(--border-subtle)] bg-[var(--surface-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {pill.label}
                  </button>
                );
              })}
            </div>

            {groupedByCategory.length === 0 ? (
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-6 text-center space-y-2">
                <ShieldCheck className="h-6 w-6 text-[#0F766E] mx-auto" />
                <p className="text-sm font-semibold text-[var(--text-primary)]">
                  No items match this evidence filter.
                </p>
              </div>
            ) : (
              <Accordion
                type="multiple"
                defaultValue={groupedByCategory.map(([cat]) => cat)}
                className="w-full"
              >
                {groupedByCategory.map(([category, items]) => (
                  <AccordionItem key={category} value={category}>
                    <AccordionTrigger className="text-sm">
                      <span className="inline-flex items-center gap-2.5">
                        <span>{category}</span>
                        <Badge variant="neutral" className="font-mono text-[10px]">
                          {items.length}
                        </Badge>
                      </span>
                    </AccordionTrigger>
                    <AccordionContent className="space-y-3">
                      {items.map((item) => {
                        const sigMeta = getSignalBadgeLabel(item.signal_type);
                        return (
                          <div
                            key={item.id}
                            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-4 space-y-2.5"
                          >
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <div className="flex items-start gap-2 min-w-0">
                                {item.severity === 'Critical' || item.severity === 'High' ? (
                                  <ShieldAlert className="h-4 w-4 text-[#DC2626] shrink-0 mt-0.5" />
                                ) : item.severity === 'Medium' ? (
                                  <AlertTriangle className="h-4 w-4 text-[#D97706] shrink-0 mt-0.5" />
                                ) : item.severity === 'Informational' ? (
                                  <Info className="h-4 w-4 text-[#64748B] shrink-0 mt-0.5" />
                                ) : (
                                  <HelpCircle className="h-4 w-4 text-[#2563EB] shrink-0 mt-0.5" />
                                )}
                                <h3 className="text-xs sm:text-sm font-bold text-[var(--text-primary)]">
                                  {item.title}
                                </h3>
                              </div>

                              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                                <Badge variant={sigMeta.variant} className="text-[10px]">
                                  {sigMeta.label}
                                </Badge>
                                <Badge
                                  variant={getSeverityBadgeVariant(item.severity)}
                                  className="text-[10px]"
                                >
                                  {item.severity}
                                </Badge>
                              </div>
                            </div>

                            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] px-3 py-2 font-mono text-[11px] text-[var(--text-primary)] break-words">
                              <span className="text-[var(--text-muted)]">
                                [{item.source_field}]{' '}
                              </span>
                              “{item.matched_phrase}”
                            </div>

                            <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                              {item.explanation}
                            </p>

                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[var(--text-muted)] pt-1">
                              <span>
                                Source:{' '}
                                <strong className="text-[var(--text-primary)]">
                                  {item.detection_source.replace(/_/g, ' ')}
                                </strong>
                              </span>
                              <span>
                                Confidence:{' '}
                                <strong className="text-[var(--text-primary)]">
                                  {item.evidence_confidence}
                                </strong>
                              </span>
                              <span>
                                Status:{' '}
                                <strong className="text-[var(--text-primary)]">
                                  {item.verification_status}
                                </strong>
                              </span>
                            </div>

                            <p className="rounded-lg bg-[#EFF6FF] dark:bg-[#2563EB]/15 px-3 py-2 text-xs font-medium text-[#1E40AF] dark:text-[#93C5FD]">
                              Recommended action: {item.recommended_action}
                            </p>
                          </div>
                        );
                      })}
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            )}
          </>
        )}
      </Card>

      {jobDescription && (
        <Card className="p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3.5">
            <div>
              <h3 className="text-base font-bold text-[var(--text-primary)]">
                Highlighted Job Description Inspection
              </h3>
              <p className="text-xs text-[var(--text-muted)]">
                Matched evidence phrases highlighted inline within the submitted text
              </p>
            </div>
            <Badge variant="neutral" className="font-mono text-[11px]">
              {highlightedPhrases.length} Flagged Phrase(s)
            </Badge>
          </div>

          <HighlightedDescription
            description={jobDescription}
            highlightedPhrases={highlightedPhrases}
          />
        </Card>
      )}
    </motion.div>
  );
}

