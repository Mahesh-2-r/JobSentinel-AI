import React from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { BadgeDollarSign, Building2, FileText, Loader2, Mail } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { StatusIndicator } from '@/components/ui/status-indicator';
import { LogoMark } from '@/components/common/Logo';
import { AnimatedVerdictGlyph } from '@/components/motion/MotionPrimitives';
import { ENV } from '@/app/config/env';
import { SCANNING_STAGES } from '../services/analysisService';

const DOCUMENT_MARKERS = [
  { id: 'doc-text', label: 'Posting Intake', unlockAt: 0 },
  { id: 'doc-keywords', label: 'Pattern Vectors', unlockAt: 1 },
  { id: 'doc-salary', label: 'Compensation Ratio', unlockAt: 2 },
  { id: 'doc-recruiter', label: 'Domain & Reqs', unlockAt: 3 },
];

export function ScanningOverlay({ isOpen, currentStageIndex = 0, jobTitle, submittedJob }) {
  const prefersReduced = useReducedMotion();
  const isLiveBackend = !ENV.USE_MOCK_ANALYSIS;
  const progressPct = Math.round(((currentStageIndex + 1) / SCANNING_STAGES.length) * 100);

  const previewTitle = submittedJob?.jobTitle?.trim() || jobTitle || 'Untitled Opportunity';
  const previewCompany = submittedJob?.companyName?.trim() || 'Unspecified Employer';
  const previewEmail = submittedJob?.recruiterEmail?.trim() || 'No email supplied';
  const previewSalary = submittedJob?.salaryAmount?.trim()
    ? `${submittedJob.salaryAmount.trim()} (${submittedJob.paymentFrequency || 'Monthly'})`
    : 'Not specified';

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="scanning-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/90 backdrop-blur-md"
        >
          <motion.div
            key="scanning-dialog"
            initial={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: 8 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-2xl rounded-xl bg-card border border-[var(--brand-primary-border)] shadow-[var(--shadow-card-hover)] p-6 sm:p-7 relative overflow-hidden"
          >
            <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[var(--brand-primary)] via-[var(--brand-secondary)] to-[var(--brand-champagne)]" />

            {/* Header */}
            <div className="flex items-start justify-between gap-3 mb-5 pb-4 border-b border-border">
              <div className="flex items-center gap-3.5 min-w-0">
                <LogoMark size="lg" />
                <div className="min-w-0">
                  <p className="text-[11px] font-mono uppercase tracking-wider text-[var(--brand-secondary)]">
                    {isLiveBackend ? 'FastAPI Risk Engine Active' : 'Heuristic Detection Simulation'}
                  </p>
                  <h3 className="text-lg font-display font-semibold text-foreground truncate">
                    Evaluating Opportunity Signals
                  </h3>
                </div>
              </div>
              <StatusIndicator
                state="active"
                size="sm"
                label="Scanning"
                labelClassName="text-xs text-[var(--risk-low)]"
              />
            </div>

            {/* Two-Column Document Specimen + Pipeline Stages */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch">
              {/* Left: Live Submitted Document Inspector with Signature Scan Line */}
              <div className="md:col-span-5 rounded-lg border border-border bg-background p-4 relative overflow-hidden flex flex-col justify-between gap-4">
                {!prefersReduced && (
                  <motion.div
                    aria-hidden="true"
                    initial={{ top: '4%' }}
                    animate={{ top: ['4%', '92%', '4%'] }}
                    transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
                    className="pointer-events-none absolute inset-x-0 h-[2px] z-10 bg-gradient-to-r from-transparent via-[var(--brand-primary)] to-transparent"
                  />
                )}

                <div className="space-y-3 relative z-0">
                  <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
                    <span>Document Dossier</span>
                    <span className="text-[var(--brand-primary)]">{progressPct}%</span>
                  </div>

                  <div className="space-y-2.5 text-xs">
                    <div className="flex items-start gap-2">
                      <FileText className="w-3.5 h-3.5 text-[var(--brand-primary)] shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <span className="block text-[10px] font-mono text-[var(--text-subtle)]">ROLE</span>
                        <p className="font-medium text-foreground truncate">{previewTitle}</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-2">
                      <Building2 className="w-3.5 h-3.5 text-[var(--brand-secondary)] shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <span className="block text-[10px] font-mono text-[var(--text-subtle)]">COMPANY</span>
                        <p className="text-muted-foreground truncate">{previewCompany}</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-2">
                      <Mail className="w-3.5 h-3.5 text-muted-foreground shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <span className="block text-[10px] font-mono text-[var(--text-subtle)]">RECRUITER</span>
                        <p className="text-muted-foreground truncate">{previewEmail}</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-2">
                      <BadgeDollarSign className="w-3.5 h-3.5 text-muted-foreground shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <span className="block text-[10px] font-mono text-[var(--text-subtle)]">COMPENSATION</span>
                        <p className="text-muted-foreground truncate">{previewSalary}</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Incremental Document Verification Markers */}
                <div className="pt-3 border-t border-border space-y-1.5">
                  <span className="block text-[10px] font-mono uppercase tracking-wider text-[var(--text-subtle)]">
                    Checkpoints
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {DOCUMENT_MARKERS.map((marker) => {
                      const unlocked = currentStageIndex >= marker.unlockAt;
                      return (
                        <div
                          key={marker.id}
                          className={`px-2 py-1 rounded border text-[10px] font-mono flex items-center gap-1.5 transition-colors duration-200 ${
                            unlocked
                              ? 'bg-[var(--risk-low-bg)] border-[var(--risk-low-border)] text-[var(--risk-low)]'
                              : 'bg-card border-border text-[var(--text-subtle)]'
                          }`}
                        >
                          {unlocked ? (
                            <AnimatedVerdictGlyph variant="safe" className="w-3 h-3 shrink-0" />
                          ) : (
                            <span className="w-1.5 h-1.5 rounded-full bg-[var(--text-subtle)] shrink-0" />
                          )}
                          <span className="truncate">{marker.label}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Right: Stage Progress Timeline */}
              <div className="md:col-span-7 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center justify-between text-xs mb-2">
                    <span className="text-muted-foreground">Verification Pipeline</span>
                    <span className="font-mono text-[var(--brand-primary)]">{progressPct}%</span>
                  </div>
                  <Progress
                    value={progressPct}
                    className="h-1.5 bg-secondary [&>[data-slot=progress-indicator]]:transition-all [&>[data-slot=progress-indicator]]:duration-300 [&>[data-slot=progress-indicator]]:bg-gradient-to-r [&>[data-slot=progress-indicator]]:from-[var(--brand-primary)] [&>[data-slot=progress-indicator]]:to-[var(--brand-secondary)]"
                  />
                </div>

                <div className="space-y-1.5">
                  {SCANNING_STAGES.map((stage, idx) => {
                    const isCompleted = idx < currentStageIndex;
                    const isActive = idx === currentStageIndex;
                    return (
                      <motion.div
                        key={stage}
                        layout="position"
                        transition={{ duration: 0.18 }}
                        className={`flex items-center gap-3 px-3 py-2 rounded-lg border text-xs transition-colors duration-200 ${
                          isActive
                            ? 'bg-secondary border-[var(--brand-primary-border)] text-foreground'
                            : isCompleted
                            ? 'bg-[var(--risk-low-bg)] border-[var(--risk-low-border)] text-[var(--risk-low)]'
                            : 'bg-background/60 border-border text-[var(--text-subtle)]'
                        }`}
                      >
                        {isCompleted ? (
                          <AnimatedVerdictGlyph variant="safe" className="w-3.5 h-3.5 text-[var(--risk-low)] shrink-0" />
                        ) : isActive ? (
                          <Loader2 className="w-3.5 h-3.5 text-[var(--brand-primary)] animate-spin shrink-0" />
                        ) : (
                          <div className="w-3.5 h-3.5 rounded-full border border-[var(--border-strong)] shrink-0" />
                        )}
                        <span className="font-medium">{stage}</span>
                      </motion.div>
                    );
                  })}
                </div>
              </div>
            </div>

            <p className="text-[11px] text-muted-foreground text-center mt-5 pt-4 border-t border-border">
              {isLiveBackend
                ? 'Analyzing posting patterns via FastAPI AI JobGuard service.'
                : 'Running client-side rule simulation — indicative patterns only.'}
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
