import type { RiskLevel } from '@/types/analysis.types';

export interface RiskMeta {
  level: RiskLevel;
  label: string;
  color: string;
  badgeClass: string;
  dotClass: string;
  summary: string;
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
    color: '#1F7A63',
    badgeClass:
      'bg-[var(--status-low-bg)] text-[var(--status-low)] border-[var(--status-low-border)]',
    dotClass: 'bg-[var(--status-low)]',
    summary: 'Few risk indicators detected in demo simulation. Always verify employers independently.',
  };
}
