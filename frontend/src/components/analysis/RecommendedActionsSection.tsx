import {
  AlertOctagon,
  Ban,
  Building2,
  CheckCircle2,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import type { RecommendedActionPlan } from '@/types/analysis.types';

interface RecommendedActionsSectionProps {
  recommendedActions?: RecommendedActionPlan | null;
  legacyRecommendations: string[];
}

export function RecommendedActionsSection({
  recommendedActions,
  legacyRecommendations,
}: RecommendedActionsSectionProps) {
  if (!recommendedActions) {
    return (
      <Card className="p-6 space-y-4">
        <div className="flex items-center gap-2 border-b border-[var(--border-subtle)] pb-3">
          <ShieldCheck className="w-5 h-5 text-[#0F766E]" />
          <h2 className="text-base font-bold text-[var(--text-primary)]">
            Section E — Recommended Action
          </h2>
        </div>
        <ul className="space-y-2.5">
          {legacyRecommendations.map((rec, idx) => (
            <li
              key={idx}
              className="flex items-start gap-2.5 text-sm leading-relaxed text-[var(--text-secondary)]"
            >
              <CheckCircle2 className="w-4 h-4 text-[#0F766E] shrink-0 mt-1" />
              <span>{rec}</span>
            </li>
          ))}
        </ul>
      </Card>
    );
  }

  const isHighCaution =
    recommendedActions.proceed_stance === 'high_caution_avoid_payment_and_pii';
  const isMediumCaution = recommendedActions.proceed_stance === 'proceed_cautiously';

  return (
    <Card className="p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
        <div className="flex items-center gap-2.5">
          {isHighCaution ? (
            <ShieldAlert className="h-5 w-5 text-[#DC2626]" />
          ) : isMediumCaution ? (
            <AlertOctagon className="h-5 w-5 text-[#D97706]" />
          ) : (
            <ShieldCheck className="h-5 w-5 text-[#0F766E]" />
          )}
          <div>
            <h2 className="text-base sm:text-lg font-bold text-[var(--text-primary)]">
              Section E — Recommended Applicant Action
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              {recommendedActions.headline}
            </p>
          </div>
        </div>

        <Badge
          variant={isHighCaution ? 'high' : isMediumCaution ? 'medium' : 'low'}
          className="text-xs font-semibold"
        >
          {isHighCaution
            ? 'High Caution Required'
            : isMediumCaution
            ? 'Proceed Cautiously'
            : 'Standard Verification'}
        </Badge>
      </div>

      {/* Payment Guidance Callout */}
      <div
        className={`rounded-xl border p-4 flex items-start gap-3 ${
          isHighCaution
            ? 'border-[var(--status-high-border)] bg-[var(--status-high-bg)]'
            : 'border-[#BFDBFE] bg-[#EFF6FF] dark:border-[#2563EB]/30 dark:bg-[#2563EB]/15'
        }`}
      >
        <Ban
          className={`h-5 w-5 shrink-0 mt-0.5 ${
            isHighCaution ? 'text-[#DC2626]' : 'text-[#2563EB]'
          }`}
        />
        <div className="space-y-0.5">
          <p className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
            Payment Guidance
          </p>
          <p className="text-xs sm:text-sm leading-relaxed text-[var(--text-secondary)]">
            {recommendedActions.payment_guidance}
          </p>
        </div>
      </div>

      {/* Three Practical Checklists */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-4 space-y-2.5">
          <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#2563EB] dark:text-[#60A5FA]">
            <CheckCircle2 className="h-4 w-4" />
            What to Verify First
          </h3>
          <ul className="space-y-2 text-xs leading-relaxed text-[var(--text-secondary)]">
            {recommendedActions.verify_items.map((item, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[#2563EB] shrink-0" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-4 space-y-2.5">
          <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#DC2626] dark:text-[#F87171]">
            <ShieldAlert className="h-4 w-4" />
            Do Not Share Yet
          </h3>
          <ul className="space-y-2 text-xs leading-relaxed text-[var(--text-secondary)]">
            {recommendedActions.do_not_share.map((item, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[#DC2626] shrink-0" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-4 space-y-2.5">
          <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0F766E] dark:text-[#2DD4BF]">
            <Building2 className="h-4 w-4" />
            Independent Employer Check
          </h3>
          <ul className="space-y-2 text-xs leading-relaxed text-[var(--text-secondary)]">
            {recommendedActions.employer_verification_steps.map((step, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[#0F766E] shrink-0" />
                <span>{step}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Card>
  );
}

