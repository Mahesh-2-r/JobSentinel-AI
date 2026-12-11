import { CheckCircle2, Cpu, Loader2 } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog';
import { Progress } from '@/components/ui/progress';
import { InfraredScanLine } from '@/components/motion/MotionPrimitives';
import { SCANNING_STAGES } from '@/services/job.service';
import { USE_MOCK } from '@/services/api';

interface ScanningOverlayProps {
  isOpen: boolean;
  stageIndex: number;
  jobTitle?: string;
}

export function ScanningOverlay({ isOpen, stageIndex, jobTitle }: ScanningOverlayProps) {
  const prefersReduced = useReducedMotion();
  const pct = Math.min(100, Math.round(((stageIndex + 1) / SCANNING_STAGES.length) * 100));

  return (
    <Dialog open={isOpen} onOpenChange={() => {}}>
      <DialogContent
        showCloseButton={false}
        onEscapeKeyDown={(e) => e.preventDefault()}
        onPointerDownOutside={(e) => e.preventDefault()}
        className="max-w-lg overflow-hidden border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--text-primary)] p-0 gap-0"
      >
        <DialogTitle className="sr-only">Scanning Opportunity Signals</DialogTitle>
        <DialogDescription className="sr-only">
          Step-by-step automated risk analysis progress for {jobTitle || 'submitted job posting'}.
        </DialogDescription>

        {/* Transform-based Progress indicator */}
        <Progress
          value={pct}
          aria-label="Job scan completion progress"
          className="h-1.5 rounded-none bg-[var(--border-subtle)]"
          indicatorClassName="bg-[var(--emerald)] rounded-none"
        />

        <div className="relative p-6 sm:p-8 space-y-6 overflow-hidden">
          <InfraredScanLine durationSec={2.4} />

          <div className="relative z-10 flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--emerald-soft)] border border-[var(--status-low-border)] text-[var(--emerald)] dark:text-[#66D1B6]">
                <Cpu className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--emerald)] dark:text-[#66D1B6]">
                  {USE_MOCK ? 'Simulated Pattern Analysis' : 'FastAPI Risk Pipeline'}
                </p>
                <h2 className="text-lg font-bold text-[var(--text-primary)] truncate">
                  Scanning Opportunity Signals
                </h2>
                {jobTitle && (
                  <p className="text-xs text-[var(--text-muted)] truncate mt-0.5">{jobTitle}</p>
                )}
              </div>
            </div>
            <span className="font-mono text-xs font-bold text-[var(--emerald)] dark:text-[#66D1B6]">
              {pct}%
            </span>
          </div>

          <div className="relative z-10 space-y-2">
            {SCANNING_STAGES.map((stage, idx) => {
              const completed = idx < stageIndex;
              const active = idx === stageIndex;

              return (
                <motion.div
                  key={stage}
                  initial={prefersReduced ? false : { opacity: 0.65, x: 0 }}
                  animate={{
                    opacity: completed || active ? 1 : 0.72,
                    x: prefersReduced ? 0 : active ? 4 : 0,
                  }}
                  transition={{ duration: 0.2, ease: 'easeOut' }}
                  className={`flex items-center gap-3 rounded-lg border px-3.5 py-2.5 text-sm transition-colors ${
                    active
                      ? 'border-[var(--emerald)] bg-[var(--emerald-soft)] text-[var(--text-primary)] font-medium'
                      : completed
                      ? 'border-[var(--status-low-border)] bg-[var(--status-low-bg)] text-[var(--text-primary)]'
                      : 'border-[var(--border-subtle)] bg-[var(--surface-bg)] text-[var(--text-muted)]'
                  }`}
                >
                  {completed ? (
                    <motion.span
                      initial={prefersReduced ? false : { scale: 0.75, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ duration: 0.18 }}
                      className="inline-flex shrink-0"
                    >
                      <CheckCircle2 className="w-4 h-4 text-[var(--status-low)]" />
                    </motion.span>
                  ) : active ? (
                    <Loader2 className="w-4 h-4 text-[var(--emerald)] animate-spin shrink-0" />
                  ) : (
                    <span className="h-2 w-2 rounded-full bg-[var(--cool-gray)] mx-1 shrink-0" />
                  )}
                  <span className="text-xs sm:text-sm">{stage}</span>
                </motion.div>
              );
            })}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
