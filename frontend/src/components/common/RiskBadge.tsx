import { Badge } from '@/components/ui/badge';
import type { RiskLevel } from '@/types/analysis.types';
import { getRiskMeta } from '@/utils/risk';

interface RiskBadgeProps {
  level: RiskLevel;
  score?: number;
  className?: string;
}

export function RiskBadge({ level, score, className }: RiskBadgeProps) {
  const meta = getRiskMeta(level);
  const variant = level === 'High' ? 'high' : level === 'Medium' ? 'medium' : 'low';

  return (
    <Badge variant={variant} className={className}>
      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${meta.dotClass}`} />
      <span>{meta.label}</span>
      {typeof score === 'number' && (
        <span className="font-mono text-[11px] opacity-85 ml-0.5">({score}/100)</span>
      )}
    </Badge>
  );
}
