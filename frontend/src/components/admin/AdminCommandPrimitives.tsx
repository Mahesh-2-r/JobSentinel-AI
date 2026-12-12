import type { ReactNode } from 'react';
import { RefreshCw, type LucideIcon } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import type { CaseSeverity, DataOrigin } from '@/services/adminIntel.service';

export function DataOriginBadge({ origin }: { origin: DataOrigin }) {
  return origin === 'demo_seed' ? (
    <Badge
      variant="medium"
      className="font-mono text-[10px] uppercase tracking-wider shrink-0"
    >
      DEMO DATA
    </Badge>
  ) : (
    <Badge
      variant="low"
      className="font-mono text-[10px] uppercase tracking-wider shrink-0"
    >
      LIVE DATA
    </Badge>
  );
}

export function SeverityBadge({ severity }: { severity: CaseSeverity | string }) {
  const norm = severity.toLowerCase();
  const variant =
    norm === 'critical' || norm === 'high'
      ? 'high'
      : norm === 'medium'
        ? 'medium'
        : 'low';
  return (
    <Badge variant={variant} className="font-mono text-[10px] uppercase shrink-0">
      {severity}
    </Badge>
  );
}

export function CommandSectionHeader({
  eyebrow,
  title,
  description,
  onRefresh,
  loading,
  actions,
}: {
  eyebrow: string;
  title: string;
  description: string;
  onRefresh?: () => void;
  loading?: boolean;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
      <div className="space-y-1 min-w-0">
        <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-[#9F1239] dark:text-[#FB7185]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#BE123C] dark:bg-[#E11D48]" aria-hidden="true" />
          {eyebrow}
        </span>
        <h2 className="font-display text-xl font-bold tracking-tight text-[var(--text-primary)] sm:text-2xl">
          {title}
        </h2>
        <p className="text-xs text-[var(--text-secondary)] max-w-2xl">{description}</p>
      </div>

      <div className="flex w-full sm:w-auto flex-wrap items-center gap-2">
        {actions}
        {onRefresh && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onRefresh}
            disabled={loading}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </Button>
        )}
      </div>
    </div>
  );
}

export function IntelStatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = 'wine',
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon: LucideIcon;
  tone?: 'wine' | 'emerald' | 'amber' | 'crimson';
}) {
  const iconTone =
    tone === 'emerald'
      ? 'text-[var(--status-low)] border-[var(--status-low-border)] bg-[var(--status-low-bg)]'
      : tone === 'amber'
        ? 'text-[var(--status-medium)] border-[var(--status-medium-border)] bg-[var(--status-medium-bg)]'
        : tone === 'crimson'
          ? 'text-[var(--status-high)] border-[var(--status-high-border)] bg-[var(--status-high-bg)]'
          : 'text-[var(--emerald)] border-[var(--border-subtle)] bg-[var(--surface-subtle)]';

  return (
    <Card interactive className="p-4 flex items-center justify-between gap-3">
      <div className="min-w-0">
        <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          {label}
        </p>
        <p className="mt-1 font-mono text-2xl font-extrabold tabular-nums text-[var(--text-primary)]">
          {value}
        </p>
        {hint && (
          <p className="mt-0.5 truncate text-[11px] text-[var(--text-muted)]">{hint}</p>
        )}
      </div>
      <div
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border ${iconTone}`}
      >
        <Icon className="h-5 w-5" aria-hidden="true" />
      </div>
    </Card>
  );
}

export function downloadTextFile(filename: string, content: string, mime = 'application/json') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
