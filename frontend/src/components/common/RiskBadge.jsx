import React from 'react';
import { ShieldAlert, ShieldCheck, AlertTriangle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

export function RiskBadge({ score, level, showIcon = true, size = 'sm' }) {
  let style = 'bg-[var(--brand-primary)]/12 text-[var(--brand-primary)] border-[var(--brand-primary)]/35';
  let Icon = ShieldCheck;
  let label = level || 'LOW RISK';

  if (score >= 61 || level === 'High Risk') {
    style = 'bg-[var(--risk-high-bg)] text-[var(--risk-high)] border-[var(--risk-high-border)]';
    Icon = ShieldAlert;
    label = level || 'HIGH RISK';
  } else if (score >= 31 || level === 'Medium Risk') {
    style = 'bg-[var(--risk-medium-bg)] text-[var(--risk-medium)] border-[var(--risk-medium-border)]';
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
    High: 'bg-[var(--risk-high-bg)] text-[var(--risk-high)] border-[var(--risk-high-border)]',
    Medium: 'bg-[var(--risk-medium-bg)] text-[var(--risk-medium)] border-[var(--risk-medium-border)]',
    Low: 'bg-secondary text-muted-foreground border-[var(--border-strong)]',
    None: 'bg-[var(--brand-primary)]/12 text-[var(--brand-primary)] border-[var(--brand-primary)]/35',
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
