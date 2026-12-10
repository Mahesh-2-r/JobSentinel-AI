import React from 'react';
import { ShieldAlert, ShieldCheck, AlertTriangle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

export function RiskBadge({ score, level, showIcon = true, size = 'sm' }) {
  let style = 'bg-[#2EF2B8]/12 text-[#2EF2B8] border-[#2EF2B8]/35';
  let Icon = ShieldCheck;
  let label = level || 'LOW RISK';

  if (score >= 61 || level === 'High Risk') {
    style = 'bg-[#FF4D6A]/12 text-[#FF4D6A] border-[#FF4D6A]/35';
    Icon = ShieldAlert;
    label = level || 'HIGH RISK';
  } else if (score >= 31 || level === 'Medium Risk') {
    style = 'bg-[#F5A623]/12 text-[#F5A623] border-[#F5A623]/35';
    Icon = AlertTriangle;
    label = level || 'MEDIUM RISK';
  }

  return (
    <Badge
      variant="outline"
      className={`rounded-md font-mono font-semibold tracking-wide gap-1.5 uppercase transition-colors ${style} ${
        size === 'md' ? 'px-3 py-1 text-[11px]' : 'px-2 py-0.5 text-[10px]'
      }`}
    >
      {showIcon && <Icon className="w-3.5 h-3.5 shrink-0" />}
      <span>{label}</span>
    </Badge>
  );
}

export function SeverityBadge({ severity }) {
  const styles = {
    High: 'bg-[#FF4D6A]/12 text-[#FF4D6A] border-[#FF4D6A]/35',
    Medium: 'bg-[#F5A623]/12 text-[#F5A623] border-[#F5A623]/35',
    Low: 'bg-[#141B22] text-[#8F9FA6] border-[#8F9FA6]/35',
    None: 'bg-[#2EF2B8]/12 text-[#2EF2B8] border-[#2EF2B8]/35',
  };

  return (
    <Badge
      variant="outline"
      className={`rounded-md font-mono text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 ${
        styles[severity] || styles.Low
      }`}
    >
      {severity === 'None' ? 'No Anomaly' : `${severity} Severity`}
    </Badge>
  );
}
