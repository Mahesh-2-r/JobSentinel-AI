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
  EvidenceSignalType,
  HighlightedPhrase,
  ScamEvidenceBreakdownResult,
} from '@/types/analysis.types';

interface ScamEvidenceSectionProps {
  scamEvidence?: ScamEvidenceBreakdownResult | null;
  jobDescription?: string;
  highlightedPhrases: HighlightedPhrase[];
}

type FindingsFilter = 'all' | 'direct_evidence' | 'suspicious_indicator' | 'unverified_information';

function getClassificationMeta(sig: EvidenceSignalType): {
  label: string;
  variant: 'high' | 'medium' | 'primary' | 'neutral';
} {
  switch (sig) {
    case 'direct_evidence':
      return { label: 'Direct evidence', variant: 'high' };
    case 'suspicious_indicator':
      return { label: 'Suspicious indicator', variant: 'medium' };
    case 'unverified_information':
      return { label: 'Unverified information', variant: 'primary' };
    case 'missing_information':
      return { label: 'Missing information', variant: 'neutral' };
  }
}

function getReadableSource(item: EvidenceItem): string {
  if (item.source_summary) return item.source_summary;
  if (item.applicant_reported || item.detection_source.includes('applicant')) {
    return 'Applicant input (not independently verified)';
  }
  if (item.source_field === 'recruiter_email') return 'Submitted recruiter email';
  if (item.source_field === 'application_url') return 'Submitted application link';
  if (item.source_field === 'salary') return 'Salary benchmark check';
  return 'Job posting text';
}

export function ScamEvidenceSection({
  scamEvidence,
  jobDescription,
  highlightedPhrases,
}: ScamEvidenceSectionProps) {
  const prefersReduced = useReducedMotion();
  const [filter, setFilter] = useState<FindingsFilter>('all');

  const { findingItems, missingItems } = useMemo(() => {
    if (!scamEvidence) {
      return { findingItems: [] as EvidenceItem[], missingItems: [] as EvidenceItem[] };
    }
    return {
      findingItems: scamEvidence.items.filter(
        (item) => item.signal_type !== 'missing_information'
      ),
      missingItems: scamEvidence.items.filter(
        (item) => item.signal_type === 'missing_information'
      ),
    };
  }, [scamEvidence]);

  const groupedByCategory = useMemo(() => {
    const filtered =
      filter === 'all'
        ? findingItems
        : findingItems.filter((item) => item.signal_type === filter);

    const groups = new Map<string, EvidenceItem[]>();
    for (const item of filtered) {
      const list = groups.get(item.category) ?? [];
      list.push(item);
      groups.set(item.category, list);
    }
    return Array.from(groups.entries());
  }, [findingItems, filter]);

  return (
    <motion.div
      initial={prefersReduced ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={prefersReduced ? { duration: 0 } : { duration: 0.25 }}
      className="space-y-5"
    >
      <Card className="p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
          <div className="flex items-center gap-2.5">
            <FileSearch className="h-5 w-5 text-[#2563EB] shrink-0" aria-hidden="true" />
            <div>
              <h2 className="text-base sm:text-lg font-bold text-[var(--text-primary)]">
                Scam Evidence Breakdown
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                What specific warning signs were found, and what should I do?
              </p>
            </div>
          </div>
          <p className="text-xs text-[var(--text-secondary)] max-w-md">
            Distinguishes direct evidence, suspicious indicators, and unverified details without treating missing company info as wrongdoing.
          </p>
        </div>

        {!scamEvidence ? (
          <p className="text-sm text-[var(--text-secondary)]">
            Detailed evidence breakdown is unavailable for this archived scan record.
          </p>
        ) : (
          <>
            {/* Plain-language classification filter pills */}
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { id: 'all', label: `All Findings (${findingItems.length})` },
                  {
                    id: 'direct_evidence',
                    label: `Direct evidence (${scamEvidence.direct_evidence_count})`,
                  },
                  {
                    id: 'suspicious_indicator',
                    label: `Suspicious indicators (${scamEvidence.suspicious_indicator_count})`,
                  },
                  {
                    id: 'unverified_information',
                    label: `Unverified (${scamEvidence.unverified_info_count})`,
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
                  {findingItems.length === 0
                    ? 'No warning signs or suspicious patterns were detected in the supplied information.'
                    : 'No findings match the selected filter.'}
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {groupedByCategory.map(([category, items]) => (
                  <div
                    key={category}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)]/50 p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-[var(--text-primary)]">
                        {category}
                      </h3>
                      <Badge variant="neutral" className="text-[11px]">
                        {items.length} {items.length === 1 ? 'finding' : 'findings'}
                      </Badge>
                    </div>

                    <div className="space-y-3">
                      {items.map((item) => {
                        const clsMeta = getClassificationMeta(item.signal_type);
                        return (
                          <div
                            key={item.id}
                            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 space-y-2.5 shadow-2xs"
                          >
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <div className="flex items-start gap-2 min-w-0">
                                {item.signal_type === 'direct_evidence' ? (
                                  <ShieldAlert className="h-4 w-4 text-[#DC2626] shrink-0 mt-0.5" />
                                ) : item.signal_type === 'suspicious_indicator' ? (
                                  <AlertTriangle className="h-4 w-4 text-[#D97706] shrink-0 mt-0.5" />
                                ) : (
                                  <HelpCircle className="h-4 w-4 text-[#2563EB] shrink-0 mt-0.5" />
                                )}
                                <p className="text-xs sm:text-sm font-bold text-[var(--text-primary)]">
                                  {item.title}
                                </p>
                              </div>

                              <Badge variant={clsMeta.variant} className="text-[11px] shrink-0">
                                {clsMeta.label}
                              </Badge>
                            </div>

                            <p className="text-xs sm:text-sm leading-relaxed text-[var(--text-secondary)]">
                              {item.explanation}
                            </p>

                            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-3 py-2 text-xs text-[var(--text-primary)] break-words">
                              <span className="font-semibold text-[var(--text-muted)]">
                                Matched detail:{' '}
                              </span>
                              <span>“{item.matched_phrase}”</span>
                            </div>

                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--text-muted)]">
                              <span>
                                Source:{' '}
                                <strong className="text-[var(--text-primary)]">
                                  {getReadableSource(item)}
                                </strong>
                              </span>
                              <span>
                                Confidence:{' '}
                                <strong className="text-[var(--text-primary)]">
                                  {item.evidence_confidence}
                                </strong>
                              </span>
                            </div>

                            <p className="rounded-lg bg-[#EFF6FF] dark:bg-[#2563EB]/15 px-3 py-2 text-xs font-medium text-[#1E40AF] dark:text-[#93C5FD]">
                              Recommended action: {item.recommended_action}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </Card>

      {/* Collapsible Missing Context & Inline Job Description Highlights */}
      {(missingItems.length > 0 || jobDescription) && (
        <Accordion type="multiple" className="w-full">
          {missingItems.length > 0 && (
            <AccordionItem value="missing-context">
              <AccordionTrigger>
                <span className="inline-flex items-center gap-2">
                  <Info className="h-4 w-4 text-slate-500 shrink-0" />
                  Missing information (not evidence of wrongdoing)
                  <Badge variant="neutral" className="text-[11px]">
                    {missingItems.length}
                  </Badge>
                </span>
              </AccordionTrigger>
              <AccordionContent className="space-y-3">
                {missingItems.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-3.5 space-y-1.5 text-xs"
                  >
                    <p className="font-semibold text-[var(--text-primary)]">{item.title}</p>
                    <p className="text-[var(--text-secondary)]">{item.explanation}</p>
                    <p className="text-[#2563EB] dark:text-[#60A5FA] font-medium">
                      Suggested check: {item.recommended_action}
                    </p>
                  </div>
                ))}
              </AccordionContent>
            </AccordionItem>
          )}

          {jobDescription && (
            <AccordionItem value="highlighted-text">
              <AccordionTrigger>
                <span className="inline-flex items-center gap-2">
                  <FileSearch className="h-4 w-4 text-[#2563EB] shrink-0" />
                  Inspect submitted posting text highlights
                  <Badge variant="neutral" className="text-[11px]">
                    {highlightedPhrases.length} flagged
                  </Badge>
                </span>
              </AccordionTrigger>
              <AccordionContent className="pt-2">
                <HighlightedDescription
                  description={jobDescription}
                  highlightedPhrases={highlightedPhrases}
                />
              </AccordionContent>
            </AccordionItem>
          )}
        </Accordion>
      )}
    </motion.div>
  );
}
