import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bookmark,
  Clock,
  FileEdit,
  FileText,
  History,
  Lock,
  Trash2,
} from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { PreviouslyScannedJobsSection } from '@/components/scanner/PreviouslyScannedJobsSection';
import type { AnalysisResult } from '@/types/analysis.types';
import type { JobDraftRecord } from '@/types/job.types';

function formatDraftDate(iso: string): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;
  return dt.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

interface WorkspaceAreasPanelProps {
  variant: 'public' | 'job_seeker';
  isAuthenticatedWorkspace: boolean;
  activeDraftId: string | null;
  drafts: JobDraftRecord[];
  scans: AnalysisResult[];
  savedIds: string[];
  isResultSaved: (id: string) => boolean;
  isRescanningId?: string | null;
  onResumeDraft: (draft: JobDraftRecord) => void;
  onDeleteDraft: (draftId: string) => Promise<void> | void;
  onScanAgain: (scan: AnalysisResult) => void;
  onEditRescan: (scan: AnalysisResult) => void;
  onToggleSave: (scan: AnalysisResult) => void;
  onDeleteScan: (scan: AnalysisResult) => void;
}

export function WorkspaceAreasPanel({
  variant,
  isAuthenticatedWorkspace,
  activeDraftId,
  drafts,
  scans,
  savedIds,
  isResultSaved,
  isRescanningId = null,
  onResumeDraft,
  onDeleteDraft,
  onScanAgain,
  onEditRescan,
  onToggleSave,
  onDeleteScan,
}: WorkspaceAreasPanelProps) {
  const [tab, setTab] = useState<'history' | 'drafts' | 'saved'>('history');
  const [draftDeleteTarget, setDraftDeleteTarget] = useState<JobDraftRecord | null>(null);

  const savedScans = scans.filter((scan) => savedIds.includes(scan.id));

  return (
    <section
      aria-labelledby="previously-scanned-heading"
      className="space-y-4 pt-2"
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2
            id="previously-scanned-heading"
            className="font-display text-xl font-bold tracking-tight text-[var(--text-primary)]"
          >
            Previously Scanned Jobs & Saved Workspace
          </h2>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
            Incomplete drafts, completed scan history, and saved opportunities stay separated so you can resume or re-scan anytime without re-typing.
          </p>
        </div>

        {variant === 'job_seeker' && (
          <div className="flex flex-wrap items-center gap-2">
            <Button asChild variant="ghost" size="sm">
              <Link to="/job-seeker/history">
                Full Scan History
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </Button>
            <Button asChild variant="ghost" size="sm">
              <Link to="/job-seeker/saved-jobs">
                Saved Opportunities
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </Button>
          </div>
        )}
      </div>

      <Tabs value={tab} onValueChange={(v) => setTab(v as typeof tab)}>
        <TabsList className="w-full sm:w-auto">
          <TabsTrigger value="history">
            <History className="w-4 h-4" />
            Scan History
            <span className="ml-1 rounded-full bg-white/20 px-1.5 py-0.5 text-[11px] tabular-nums">
              {scans.length}
            </span>
          </TabsTrigger>

          <TabsTrigger value="drafts">
            <FileEdit className="w-4 h-4" />
            Saved Drafts
            <span className="ml-1 rounded-full bg-white/20 px-1.5 py-0.5 text-[11px] tabular-nums">
              {isAuthenticatedWorkspace ? drafts.length : 0}
            </span>
          </TabsTrigger>

          <TabsTrigger value="saved">
            <Bookmark className="w-4 h-4" />
            Saved Opportunities
            <span className="ml-1 rounded-full bg-white/20 px-1.5 py-0.5 text-[11px] tabular-nums">
              {isAuthenticatedWorkspace ? savedScans.length : 0}
            </span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="history">
          <PreviouslyScannedJobsSection
            scans={scans}
            variant={variant}
            isResultSaved={isResultSaved}
            isRescanningId={isRescanningId}
            onScanAgain={onScanAgain}
            onEditRescan={onEditRescan}
            onToggleSave={onToggleSave}
            onDeleteScan={onDeleteScan}
            limit={8}
            emptyMessage={
              isAuthenticatedWorkspace
                ? 'No completed scans recorded in your workspace yet. Analyse a job posting above to create your first report.'
                : 'No scans analyzed in this guest browser session yet. Submit a job above to run an instant verification.'
            }
          />
        </TabsContent>

        <TabsContent value="drafts">
          {!isAuthenticatedWorkspace ? (
            <Card className="p-6 border border-[var(--border-subtle)] bg-[var(--surface-card)]">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#2563EB]/10 text-[#2563EB] dark:text-[#60A5FA]">
                    <Lock className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-[var(--text-primary)]">
                      Sign in to sync saved drafts to your account
                    </h3>
                    <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                      Public scanning never exposes private user drafts. Unsubmitted text in your current form uses temporary browser-only recovery.
                    </p>
                  </div>
                </div>
                <Button asChild variant="primary" size="sm">
                  <Link to="/login">Sign In to Save Drafts</Link>
                </Button>
              </div>
            </Card>
          ) : drafts.length === 0 ? (
            <Card className="p-6 text-center border-dashed border-[var(--border-strong)] bg-[var(--surface-bg)]">
              <p className="text-sm font-medium text-[var(--text-secondary)]">
                No incomplete drafts stored. Typing into the form above auto-saves a draft to your account automatically.
              </p>
            </Card>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {drafts.map((draft) => {
                const isCurrent = draft.draft_id === activeDraftId;
                return (
                  <Card
                    key={draft.draft_id}
                    className={`p-4 sm:p-5 flex flex-col justify-between gap-4 border ${
                      isCurrent
                        ? 'border-[#2563EB] bg-[#EFF6FF]/40 dark:bg-[#1E3A8A]/15'
                        : 'border-[var(--border-subtle)] bg-[var(--surface-card)]'
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <FileText className="w-4 h-4 shrink-0 text-[#2563EB]" />
                          <h4 className="text-sm font-bold text-[var(--text-primary)] truncate">
                            {draft.job_title || 'Untitled Job Draft'}
                          </h4>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {isCurrent && (
                            <Badge variant="primary" className="text-[10px]">
                              Active in Form
                            </Badge>
                          )}
                          <Badge variant="neutral" className="text-[10px]">
                            {draft.submission_mode === 'url' ? 'Job URL' : 'Pasted Post'}
                          </Badge>
                        </div>
                      </div>

                      <p className="text-xs font-medium text-[var(--text-secondary)]">
                        {draft.company_name || 'Company not yet entered'}
                        {draft.location ? ` · ${draft.location}` : ''}
                      </p>

                      <p className="text-xs text-[var(--text-muted)] line-clamp-2">
                        {draft.job_description || 'No description text saved yet.'}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3">
                      <span className="inline-flex items-center gap-1 text-[11px] text-[var(--text-muted)]">
                        <Clock className="w-3.5 h-3.5" />
                        Saved {formatDraftDate(draft.updated_at)}
                      </span>

                      <div className="flex items-center gap-1.5">
                        <Button
                          type="button"
                          variant={isCurrent ? 'secondary' : 'primary'}
                          size="sm"
                          onClick={() => onResumeDraft(draft)}
                        >
                          {isCurrent ? 'Loaded' : 'Resume Draft'}
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label={`Delete draft ${draft.job_title || draft.draft_id}`}
                          onClick={() => setDraftDeleteTarget(draft)}
                          className="text-[var(--text-muted)] hover:text-[#DC2626]"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </TabsContent>

        <TabsContent value="saved">
          {!isAuthenticatedWorkspace ? (
            <Card className="p-6 border border-[var(--border-subtle)] bg-[var(--surface-card)]">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0F766E]/10 text-[#0F766E] dark:text-[#2DD4BF]">
                    <Bookmark className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-[var(--text-primary)]">
                      Sign in to bookmark and compare opportunities
                    </h3>
                    <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                      Saved opportunities are persisted securely in your Job Seeker account.
                    </p>
                  </div>
                </div>
                <Button asChild variant="primary" size="sm">
                  <Link to="/login">Sign In</Link>
                </Button>
              </div>
            </Card>
          ) : (
            <PreviouslyScannedJobsSection
              scans={savedScans}
              variant={variant}
              isResultSaved={isResultSaved}
              isRescanningId={isRescanningId}
              onScanAgain={onScanAgain}
              onEditRescan={onEditRescan}
              onToggleSave={onToggleSave}
              onDeleteScan={onDeleteScan}
              emptyMessage="You have not saved any analyzed opportunities yet. Click 'Save Opportunity' on any completed scan to revisit it here."
            />
          )}
        </TabsContent>
      </Tabs>

      <ConfirmDialog
        open={Boolean(draftDeleteTarget)}
        onOpenChange={(open) => !open && setDraftDeleteTarget(null)}
        title="Delete Saved Draft"
        description={
          draftDeleteTarget
            ? `Permanently delete the draft "${draftDeleteTarget.job_title || 'Untitled Draft'}"?`
            : ''
        }
        onConfirm={() => {
          if (draftDeleteTarget) {
            onDeleteDraft(draftDeleteTarget.draft_id);
          }
        }}
      />
    </section>
  );
}

