import React from 'react';
import { motion } from 'motion/react';
import { CheckCircle2, Cpu, Loader2 } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { StatusIndicator } from '@/components/ui/status-indicator';
import { SCANNING_STAGES } from '../../services/analysis/analysisService';

export function ScanningOverlay({ isOpen, currentStageIndex = 0, jobTitle }) {
  if (!isOpen) return null;

  const progressPct = Math.round(((currentStageIndex + 1) / SCANNING_STAGES.length) * 100);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#080B0E]/92 backdrop-blur-md">
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="w-full max-w-lg rounded-xl bg-[#0E1318] border border-[#2EF2B8]/35 shadow-2xl p-6 sm:p-8 relative overflow-hidden"
      >
        <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#2EF2B8] via-[#C8FF3D] to-[#2EF2B8]" />

        <div className="flex items-start justify-between gap-3 mb-6">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-lg bg-[#141B22] border border-[#2EF2B8]/40 flex items-center justify-center shrink-0">
              <Cpu className="w-5 h-5 text-[#2EF2B8]" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-mono uppercase tracking-wider text-[#C8FF3D]">
                Simulated Frontend Analysis
              </p>
              <h3 className="text-lg font-display font-semibold text-[#F2F6F5] truncate">
                Evaluating Opportunity Signals
              </h3>
              {jobTitle && <p className="text-xs text-[#8F9FA6] truncate mt-0.5">{jobTitle}</p>}
            </div>
          </div>
          <StatusIndicator state="active" size="sm" label="Scanning" labelClassName="text-xs text-[#2EF2B8]" />
        </div>

        <div className="mb-6">
          <div className="flex items-center justify-between text-xs mb-2">
            <span className="text-[#8F9FA6]">Heuristic Evaluation Pipeline</span>
            <span className="font-mono text-[#2EF2B8]">{progressPct}%</span>
          </div>
          <Progress
            value={progressPct}
            className="h-1.5 bg-[#141B22] [&>[data-slot=progress-indicator]]:bg-gradient-to-r [&>[data-slot=progress-indicator]]:from-[#2EF2B8] [&>[data-slot=progress-indicator]]:to-[#C8FF3D]"
          />
        </div>

        <div className="space-y-2">
          {SCANNING_STAGES.map((stage, idx) => {
            const isCompleted = idx < currentStageIndex;
            const isActive = idx === currentStageIndex;
            return (
              <div
                key={stage}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-lg border text-sm transition-colors ${
                  isActive
                    ? 'bg-[#141B22] border-[#2EF2B8]/55 text-[#F2F6F5]'
                    : isCompleted
                    ? 'bg-[#2EF2B8]/10 border-[#2EF2B8]/30 text-[#8BF8D6]'
                    : 'bg-[#080B0E]/70 border-[#8F9FA6]/12 text-[#586972]'
                }`}
              >
                {isCompleted ? (
                  <CheckCircle2 className="w-4 h-4 text-[#2EF2B8] shrink-0" />
                ) : isActive ? (
                  <Loader2 className="w-4 h-4 text-[#C8FF3D] animate-spin shrink-0" />
                ) : (
                  <div className="w-4 h-4 rounded-full border border-[#8F9FA6]/25 shrink-0" />
                )}
                <span className="font-medium text-xs sm:text-sm">{stage}</span>
              </div>
            );
          })}
        </div>

        <p className="text-[11px] text-[#8F9FA6] text-center mt-5">
          Running client-side rule simulation — not connected to a live ML model.
        </p>
      </motion.div>
    </div>
  );
}
