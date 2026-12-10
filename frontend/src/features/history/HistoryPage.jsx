import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { History, ScanSearch } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { AnalysesTable } from '@/components/common/AnalysesTable';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { EmptyState } from '@/components/common/EmptyState';
import { Reveal } from '@/components/motion/MotionPrimitives';
import { useApp } from '@/app/providers/AppProvider';

export function HistoryPage() {
  const { analyses, savedIds, toggleSaveOpportunity, deleteAnalysis } = useApp();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [deleteTarget, setDeleteTarget] = useState(null);

  const initialQuery = searchParams.get('q') || '';

  return (
    <DashboardLayout
      title="Scan History"
      subtitle="Search, filter, sort, and manage all previously checked job opportunities"
    >
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-border">
          <p className="text-xs text-muted-foreground">
            <span className="text-foreground font-semibold font-mono">{analyses.length}</span> stored{' '}
            {analyses.length === 1 ? 'scan' : 'scans'} in your account
          </p>
          <Button
            asChild
            size="sm"
            className="rounded-md bg-[var(--cta-bg)] hover:bg-[var(--cta-hover)] text-[var(--cta-text)] font-semibold"
          >
            <Link to="/analyze">
              <ScanSearch className="w-4 h-4" />
              Check a Job
            </Link>
          </Button>
        </div>

        {analyses.length === 0 ? (
          <Reveal>
            <EmptyState
              icon={History}
              title="Your analysis history is empty"
              description="Once you analyze a job or internship posting, the full risk report will be persisted here locally."
              actionLabel="Analyze a Job"
              onAction={() => navigate('/analyze')}
            />
          </Reveal>
        ) : (
          <Reveal>
            <AnalysesTable
              analyses={analyses}
              savedIds={savedIds}
              onToggleSave={toggleSaveOpportunity}
              onDeleteRequest={(item) => setDeleteTarget(item)}
              initialSearch={initialQuery}
              pageSize={6}
              onEmptyAction={() => navigate('/analyze')}
            />
          </Reveal>
        )}
      </div>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteAnalysis(deleteTarget.id)}
        title="Delete History Entry"
        message={
          deleteTarget
            ? `Permanently remove "${deleteTarget.input.jobTitle}" (${deleteTarget.input.companyName}) from your local history?`
            : ''
        }
        confirmLabel="Delete"
      />
    </DashboardLayout>
  );
}
