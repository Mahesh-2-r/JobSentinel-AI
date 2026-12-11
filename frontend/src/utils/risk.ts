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
      color: '#E5484D',
      badgeClass: 'bg-[#FEF3F2] text-[#E5484D] border-[#FECDCA]',
      dotClass: 'bg-[#E5484D]',
      summary: 'Multiple strong fraud warning patterns detected. Do not pay fees or share sensitive IDs.',
    };
  }
  if (level === 'Medium') {
    return {
      level: 'Medium',
      label: 'Medium Risk',
      color: '#F2A93B',
      badgeClass: 'bg-[#FFFAEB] text-[#B45309] border-[#FEDF89]',
      dotClass: 'bg-[#F2A93B]',
      summary: 'Unverified or suspicious recruitment signals present. Verify the company independently.',
    };
  }
  return {
    level: 'Low',
    label: 'Low Risk',
    color: '#16A36A',
    badgeClass: 'bg-[#ECFDF3] text-[#16A36A] border-[#ABEFC6]',
    dotClass: 'bg-[#16A36A]',
    summary: 'Few risk indicators detected in demo simulation. Always verify employers independently.',
  };
}
