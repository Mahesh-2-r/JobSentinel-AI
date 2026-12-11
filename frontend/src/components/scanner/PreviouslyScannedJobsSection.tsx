import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bookmark,
  Calendar,
  ExternalLink,
  Pencil,
  RotateCw,
  Trash2,
} from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { RiskBadge } from '@/components/common/RiskBadge';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import type { AnalysisResult } from '@/types/analysis.types';

function formatScanTimestamp(iso: string): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;
  return dt.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

interface PreviouslyScannedJobsSectionProps {
  scans: AnalysisResult[];
  variant: 'public' | 'job_seeker';
  isResultSaved: (id: string) => boolean;
  onScanAgain: (scan: AnalysisResult) => void;
  onEditRescan: (scan: AnalysisResult) => void;
  onToggleSave: (scan: AnalysisResult) => void;
  onDeleteScan: (scan: AnalysisResult) => void;
  isRescanningId?: string | null;
  limit?: number;
  emptyMessage?: string;
}

export function PreviouslyScannedJobsSection({
  scans,
  variant,
  isResultSaved,
  onScanAgain,
  onEditRescan,
  onToggleSave,
  onDeleteScan,
  isRescanningId = null,
  limit,
  emptyMessage = 'No completed job scans yet. Submit a posting above to generate your first verification report.',
}: PreviouslyScannedJobsSectionProps) {
  const prefersReduced = useReducedMotion();
  const [deleteTarget, setDeleteTarget] = useState<AnalysisResult | null>(null);

  const visibleScans = typeof limit === 'number' ? scans.slice(0, limit) : scans;
  const detailBase = variant === 'job_seeker' ? '/job-seeker/analysis' : '/analysis';

  if (visibleScans.length === 0) {
    return (
      <Card className="p-6 text-center border-dashed border-[var(--border-strong)] bg-[var(--surface-bg)]">
        <p className="text-sm font-medium text-[var(--text-secondary)]">{emptyMessage}</p>
      </Card>
    );
  }

  return (
    <>
      <div className="space-y-3">
        {visibleScans.map((item, idx) => {
          const saved = isResultSaved(item.id);
          const isBusy = isRescanningId === item.id;
          const assessmentLabel =
            item.predictionLabel ||
            (item.riskLevel === 'High'
              ? 'Potentially Fraudulent'
              : item.riskLevel === 'Medium'
                ? 'Requires Caution'
                : 'Low Risk Signals');
          const statusLabel = item.parentAnalysisId ? 'Re-scan Completed' : 'Completed';

          return (
            <motion.div
              key={item.id}
              initial={prefersReduced ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={prefersReduced ? { duration: 0 } : { duration: 0.2, delay: idx * 0.03 }}
            >
              <Card className="p-4 sm:p-5 bg-[var(--surface-card)] border border-[var(--border-subtle)] hover:border-[#2563EB]/40 transition-colors">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="text-sm sm:text-base font-bold text-[var(--text-primary)] truncate">
                        {item.input.jobTitle}
                      </h4>
                      <RiskBadge level={item.riskLevel} score={item.riskScore} />
                      <Badge
                        variant={item.parentAnalysisId ? 'primary' : 'neutral'}
                        className="text-[11px]"
                      >
                        {statusLabel}
                      </Badge>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--text-secondary)]">
                      <span className="font-medium text-[var(--text-primary)]">
                        {item.input.companyName || 'Company omitted'}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[var(--text-muted)]">
                        <Calendar className="w-3.5 h-3.5" />
                        Last scan: {formatScanTimestamp(item.analyzedAt)}
                      </span>
                      <span className="text-[var(--text-muted)]">
                        Assessment:{' '}
                        <strong className="font-semibold text-[var(--text-primary)]">
                          {assessmentLabel}
                        </strong>
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <Button asChild variant="secondary" size="sm">
                      <Link to={`${detailBase}/${item.id}`}>
                        View Previous Results
                        <ExternalLink className="w-3.5 h-3.5" />
                      </Link>
                    </Button>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={Boolean(isRescanningId)}
                      onClick={() => onScanAgain(item)}
                    >
                      <RotateCw className={`w-3.5 h-3.5 ${isBusy ? 'animate-spin' : ''}`} />
                      {isBusy ? 'Scanning...' : 'Scan Again'}
                    </Button>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={Boolean(isRescanningId)}
                      onClick={() => onEditRescan(item)}
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      Edit & Re-scan
                    </Button>

                    {variant === 'job_seeker' && (
                      <Button
                        type="button"
                        variant={saved ? 'navy' : 'ghost'}
                        size="sm"
                        onClick={() => onToggleSave(item)}
                        aria-label={saved ? 'Remove saved opportunity' : 'Save Opportunity'}
                      >
                        <Bookmark className={`w-3.5 h-3.5 ${saved ? 'fill-current' : ''}`} />
                        {saved ? 'Saved' : 'Save Opportunity'}
                      </Button>
                    )}

                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={`Delete scan ${item.input.jobTitle}`}
                      onClick={() => setDeleteTarget(item)}
                      className="text-[var(--text-muted)] hover:text-[#DC2626]"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </Card>
            </motion.div>
          );
        })}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Scan Record"
        description={
          deleteTarget
            ? `Remove the scan record for "${deleteTarget.input.jobTitle}"? This action cannot be undone.`
            : ''
        }
        onConfirm={() => {
          if (deleteTarget) {
            onDeleteScan(deleteTarget);
          }
        }}
      />
    </>
  );
}

