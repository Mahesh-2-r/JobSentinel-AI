import type { OverallAssessmentTier, RiskLevel } from '@/types/analysis.types';

export interface RiskMeta {
  level: RiskLevel;
  label: string;
  color: string;
  badgeClass: string;
  dotClass: string;
  summary: string;
}

export interface AssessmentTierMeta {
  tier: OverallAssessmentTier;
  label: string;
  color: string;
  badgeClass: string;
  dotClass: string;
  summary: string;
}

export function getAssessmentTierMeta(
  tier?: OverallAssessmentTier,
  fallbackLevel: RiskLevel = 'Low'
): AssessmentTierMeta {
  const effectiveTier: OverallAssessmentTier =
    tier ??
    (fallbackLevel === 'High'
      ? 'High concern'
      : fallbackLevel === 'Medium'
      ? 'Moderate concern'
      : 'Low concern');

  if (effectiveTier === 'High concern') {
    return {
      tier: effectiveTier,
      label: 'High concern',
      color: '#DC2626',
      badgeClass:
        'bg-[var(--status-high-bg)] text-[#DC2626] dark:text-[#F87171] border-[var(--status-high-border)]',
      dotClass: 'bg-[#DC2626]',
      summary: 'Strong recruitment warning signs were found. Do not pay fees or share sensitive IDs.',
    };
  }
  if (effectiveTier === 'Moderate concern') {
    return {
      tier: effectiveTier,
      label: 'Moderate concern',
      color: '#D97706',
      badgeClass:
        'bg-[var(--status-medium-bg)] text-[#B45309] dark:text-[#FBBF24] border-[var(--status-medium-border)]',
      dotClass: 'bg-[#D97706]',
      summary: 'Some suspicious or conflicting details were found. Verify the employer directly before applying.',
    };
  }
  if (effectiveTier === 'Insufficient information') {
    return {
      tier: effectiveTier,
      label: 'Insufficient information',
      color: '#475569',
      badgeClass:
        'bg-slate-100 text-slate-700 dark:bg-slate-800/70 dark:text-slate-300 border-slate-300 dark:border-slate-700',
      dotClass: 'bg-slate-500',
      summary:
        'Too few verifiable employer or pay details were supplied. Confirm company details directly before sharing personal info.',
    };
  }
  return {
    tier: effectiveTier,
    label: 'Low concern',
    color: '#0F766E',
    badgeClass:
      'bg-[var(--status-low-bg)] text-[var(--status-low)] border-[var(--status-low-border)]',
    dotClass: 'bg-[var(--status-low)]',
    summary: 'No major fraud signals detected. Standard employer verification still applies.',
  };
}

export function getRiskMeta(level: RiskLevel): RiskMeta {
  if (level === 'High') {
    return {
      level: 'High',
      label: 'High Risk',
      color: '#DC2626',
      badgeClass:
        'bg-[var(--status-high-bg)] text-[#DC2626] dark:text-[#F87171] border-[var(--status-high-border)]',
      dotClass: 'bg-[#DC2626]',
      summary: 'Multiple strong fraud warning patterns detected. Do not pay fees or share sensitive IDs.',
    };
  }
  if (level === 'Medium') {
    return {
      level: 'Medium',
      label: 'Medium Risk',
      color: '#D97706',
      badgeClass:
        'bg-[var(--status-medium-bg)] text-[#B45309] dark:text-[#FBBF24] border-[var(--status-medium-border)]',
      dotClass: 'bg-[#D97706]',
      summary: 'Unverified or suspicious recruitment signals present. Verify the company independently.',
    };
  }
  return {
    level: 'Low',
    label: 'Low Risk',
    color: '#0F766E',
    badgeClass:
      'bg-[var(--status-low-bg)] text-[var(--status-low)] border-[var(--status-low-border)]',
    dotClass: 'bg-[var(--status-low)]',
    summary: 'No direct warning signs triggered. Always confirm employer details on official channels.',
  };
}
