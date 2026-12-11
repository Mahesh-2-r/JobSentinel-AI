import { useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Info,
  X,
} from 'lucide-react';
import type { HighlightedPhrase, RiskLevel } from '@/types/analysis.types';
import { RiskBadge } from '@/components/common/RiskBadge';
import { cn } from '@/lib/utils';

interface Segment {
  text: string;
  match?: HighlightedPhrase;
  index?: number;
}

function buildHighlightedSegments(
  description: string,
  phrases: HighlightedPhrase[]
): { segments: Segment[]; matchedList: Array<HighlightedPhrase & { num: number }> } {
  if (!description || phrases.length === 0) {
    return { segments: [{ text: description }], matchedList: [] };
  }

  const lowerDesc = description.toLowerCase();
  const candidates: Array<{ start: number; end: number; item: HighlightedPhrase }> = [];

  for (const item of phrases) {
    const needle = item.phrase?.trim();
    if (!needle) continue;
    const lowerNeedle = needle.toLowerCase();
    let searchFrom = 0;
    while (searchFrom < lowerDesc.length) {
      const idx = lowerDesc.indexOf(lowerNeedle, searchFrom);
      if (idx === -1) break;
      candidates.push({ start: idx, end: idx + needle.length, item });
      searchFrom = idx + needle.length;
    }
  }

  candidates.sort((a, b) => a.start - b.start || b.end - b.start - (a.end - a.start));
  const accepted: typeof candidates = [];
  let cursor = 0;
  for (const c of candidates) {
    if (c.start >= cursor) {
      accepted.push(c);
      cursor = c.end;
    }
  }

  const segments: Segment[] = [];
  const matchedList: Array<HighlightedPhrase & { num: number }> = [];
  let pos = 0;

  accepted.forEach((span, idx) => {
    if (span.start > pos) {
      segments.push({ text: description.slice(pos, span.start) });
    }
    const num = idx + 1;
    segments.push({
      text: description.slice(span.start, span.end),
      match: span.item,
      index: num,
    });
    matchedList.push({ ...span.item, phrase: description.slice(span.start, span.end), num });
    pos = span.end;
  });

  if (pos < description.length) {
    segments.push({ text: description.slice(pos) });
  }

  return { segments, matchedList };
}

function getHighlightClasses(severity: RiskLevel, selected: boolean): string {
  if (severity === 'High') {
    return selected
      ? 'bg-[#E5484D] text-white ring-2 ring-[#E5484D]/35'
      : 'bg-[#FEF3F2] text-[#B42318] border-b-2 border-[#E5484D] hover:bg-[#FEE4E2]';
  }
  if (severity === 'Medium') {
    return selected
      ? 'bg-[#F2A93B] text-[#101B36] dark:text-[#101B36] ring-2 ring-[#F2A93B]/35'
      : 'bg-[#FFFAEB] text-[#92400E] border-b-2 border-[#F2A93B] hover:bg-[#FEF0C7]';
  }
  return selected
    ? 'bg-[#16A36A] text-white ring-2 ring-[#16A36A]/35'
    : 'bg-[#ECFDF3] text-[#065F46] border-b-2 border-[#16A36A] hover:bg-[#D1FADF]';
}

interface HighlightedDescriptionProps {
  description: string;
  highlightedPhrases: HighlightedPhrase[];
}

export function HighlightedDescription({
  description,
  highlightedPhrases,
}: HighlightedDescriptionProps) {
  const prefersReduced = useReducedMotion();
  const { segments, matchedList } = useMemo(
    () => buildHighlightedSegments(description, highlightedPhrases),
    [description, highlightedPhrases]
  );

  const [activeNum, setActiveNum] = useState<number | null>(
    matchedList.length > 0 ? matchedList[0].num : null
  );

  const selectedPhrase = useMemo(
    () => matchedList.find((m) => m.num === activeNum) ?? null,
    [matchedList, activeNum]
  );

  const stepSelection = (dir: -1 | 1) => {
    if (matchedList.length === 0) return;
    if (activeNum === null) {
      setActiveNum(matchedList[0].num);
      return;
    }
    const currentIdx = matchedList.findIndex((m) => m.num === activeNum);
    const nextIdx = (currentIdx + dir + matchedList.length) % matchedList.length;
    setActiveNum(matchedList[nextIdx].num);
  };

  return (
    <div className="space-y-5">
      {/* Original Job Description with One-by-One Staggered Inline Highlights */}
      <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] pb-2.5">
          <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
            Submitted Job Description
          </span>
          <span className="text-xs text-[#64748B]">
            {matchedList.length > 0
              ? `${matchedList.length} highlighted phrase(s) — click any highlight to open its reason`
              : 'No specific suspicious phrases matched inside text'}
          </span>
        </div>

        <p className="whitespace-pre-wrap text-sm leading-7 text-[#101B36]">
          {segments.map((seg, i) => {
            if (!seg.match || !seg.index) {
              return <span key={i}>{seg.text}</span>;
            }
            const isSelected = activeNum === seg.index;
            const staggerDelay = prefersReduced ? 0 : Math.min((seg.index - 1) * 0.09, 0.72);
            return (
              <motion.button
                key={`${seg.match.id}-${i}`}
                type="button"
                initial={prefersReduced ? false : { opacity: 0, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={
                  prefersReduced
                    ? { duration: 0 }
                    : { duration: 0.22, delay: staggerDelay, ease: 'easeOut' }
                }
                whileTap={prefersReduced ? undefined : { scale: 0.97 }}
                onClick={() =>
                  setActiveNum((prev) => (prev === seg.index ? null : (seg.index ?? null)))
                }
                aria-expanded={isSelected}
                title={seg.match.reason}
                className={cn(
                  'inline items-baseline rounded px-1.5 py-0.5 font-semibold transition-[transform,background-color,color] duration-150 cursor-pointer mx-0.5',
                  getHighlightClasses(seg.match.severity, isSelected)
                )}
              >
                <span>{seg.text}</span>
                <sup className="ml-1 font-mono text-[10px] opacity-85">#{seg.index}</sup>
              </motion.button>
            );
          })}
        </p>
      </div>

      {/* Smooth Opened Reason Inspector when a Highlight is Selected */}
      <AnimatePresence mode="wait">
        {selectedPhrase && (
          <motion.div
            key={`inspector-${selectedPhrase.num}-${selectedPhrase.id}`}
            initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 6, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -4, scale: 0.99 }}
            transition={prefersReduced ? { duration: 0 } : { duration: 0.18, ease: 'easeOut' }}
            role="region"
            aria-label={`Explanation for flagged phrase ${selectedPhrase.num}`}
            className="rounded-xl border border-[#315EF5]/35 bg-[#EEF3FF]/70 p-4 space-y-2.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex h-6 items-center rounded-md bg-[#101B36] px-2 font-mono text-[11px] font-bold text-white">
                  Flag #{selectedPhrase.num}
                </span>
                <span className="text-sm font-bold text-[#101B36]">
                  &ldquo;{selectedPhrase.phrase}&rdquo;
                </span>
                <RiskBadge
                  level={selectedPhrase.severity}
                  className="text-[10px] px-2 py-0"
                />
              </div>

              <div className="flex items-center gap-1">
                {matchedList.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() => stepSelection(-1)}
                      aria-label="Previous highlighted phrase"
                      className="rounded-md border border-[#CBD5E1] bg-white p-1 text-[#475569] hover:text-[#101B36] transition-transform active:scale-95 cursor-pointer"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => stepSelection(1)}
                      aria-label="Next highlighted phrase"
                      className="rounded-md border border-[#CBD5E1] bg-white p-1 text-[#475569] hover:text-[#101B36] transition-transform active:scale-95 cursor-pointer"
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => setActiveNum(null)}
                  aria-label="Close highlighted reason"
                  className="rounded-md border border-[#CBD5E1] bg-white p-1 text-[#475569] hover:text-[#101B36] transition-transform active:scale-95 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <p className="text-xs font-semibold text-[#315EF5]">{selectedPhrase.category}</p>
            <p className="text-xs sm:text-sm leading-relaxed text-[#101B36]">
              {selectedPhrase.reason}
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Phrase Reasons Panel */}
      {matchedList.length > 0 ? (
        <div className="space-y-2.5">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
            All Highlighted Phrases &amp; Reasons
          </p>
          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
            {matchedList.map((item) => {
              const isSelected = activeNum === item.num;
              return (
                <button
                  key={`${item.id}-${item.num}`}
                  type="button"
                  onClick={() => setActiveNum(item.num)}
                  className={cn(
                    'rounded-xl border p-3.5 text-left transition-[transform,border-color,background-color] duration-150 active:scale-[0.99] motion-reduce:transform-none cursor-pointer',
                    isSelected
                      ? 'border-[#315EF5] bg-[#EEF3FF]/60'
                      : 'border-[#E2E8F0] bg-white hover:border-[#CBD5E1]'
                  )}
                >
                  <div className="flex items-start justify-between gap-2 mb-1.5">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#101B36]">
                      <span className="inline-flex h-5 w-5 items-center justify-center rounded-md bg-[#101B36] font-mono text-[10px] text-white">
                        {item.num}
                      </span>
                      <span className="underline decoration-[#E5484D]/50 underline-offset-2">
                        &ldquo;{item.phrase}&rdquo;
                      </span>
                    </span>
                    <RiskBadge level={item.severity} className="shrink-0 text-[10px] px-2 py-0" />
                  </div>
                  <p className="text-[11px] font-semibold text-[#315EF5] mb-0.5">
                    {item.category}
                  </p>
                  <p className="text-xs leading-relaxed text-[#475569]">{item.reason}</p>
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="flex items-start gap-2.5 rounded-xl border border-[#ABEFC6] bg-[#ECFDF3] p-4 text-xs text-[#065F46]">
          <CheckCircle2 className="w-4 h-4 text-[#16A36A] shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">No explicit scam keywords matched in description</p>
            <p className="mt-0.5 text-[#047857]">
              Always review recruiter email domains, company websites, and compensation claims
              separately before applying.
            </p>
          </div>
        </div>
      )}

      <div className="flex items-center gap-2 text-[11px] text-[#64748B]">
        <Info className="w-3.5 h-3.5 text-[#315EF5] shrink-0" />
        <span>
          Highlighted phrases reflect automated pattern cues, not verified employer facts.
        </span>
      </div>
    </div>
  );
}

export { AlertTriangle };
