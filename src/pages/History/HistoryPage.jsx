import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { History, ScanSearch } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { AnalysesTable } from '../../components/tables/AnalysesTable';
import { ConfirmDialog } from '../../components/shared/ConfirmDialog';
import { EmptyState } from '../../components/shared/EmptyState';
import { useApp } from '../../context/AppContext';

export function HistoryPage() {
  const { analyses, savedIds, toggleSaveOpportunity, deleteAnalysis } = useApp();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [deleteTarget, setDeleteTarget] = useState(null);

  const initialQuery = searchParams.get('q') || '';

  return (
    <DashboardLayout
      title="Analysis History"
      subtitle="Search, filter, sort, and manage all stored opportunity assessments"
    >
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#8F9FA6]/16">
          <p className="text-xs text-[#8F9FA6]">
            <span className="text-[#F2F6F5] font-semibold font-mono">{analyses.length}</span> stored{' '}
            {analyses.length === 1 ? 'analysis' : 'analyses'} in local workspace
          </p>
          <Button
            asChild
            size="sm"
            className="rounded-md bg-[#C8FF3D] hover:bg-[#2EF2B8] text-[#080B0E] font-semibold"
          >
            <Link to="/analyze">
              <ScanSearch className="w-4 h-4" />
              New Analysis
            </Link>
          </Button>
        </div>

        {analyses.length === 0 ? (
          <EmptyState
            icon={History}
            title="Your analysis history is empty"
            description="Once you analyze a job or internship posting, the full risk report will be persisted here locally."
            actionLabel="Analyze a Job"
            onAction={() => navigate('/analyze')}
          />
        ) : (
          <AnalysesTable
            analyses={analyses}
            savedIds={savedIds}
            onToggleSave={toggleSaveOpportunity}
            onDeleteRequest={(item) => setDeleteTarget(item)}
            initialSearch={initialQuery}
            pageSize={6}
            onEmptyAction={() => navigate('/analyze')}
          />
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
