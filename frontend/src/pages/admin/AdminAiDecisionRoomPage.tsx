import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowUpRight, CheckCircle2, Cpu, Send } from 'lucide-react';
import { toast } from 'sonner';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CommandSectionHeader } from '@/components/admin/AdminCommandPrimitives';
import {
  fetchAiDecisionsApi,
  reviewAiDecisionApi,
} from '@/services/adminIntel.service';

interface DecisionEntry {
  analysis_id: string;
  job_title: string;
  company_name: string;
  prediction: string;
  risk_score: number;
  risk_level: string;
  confidence_note: string;
  model_name: string;
  created_at: string;
  explanation: string;
  indicators: Array<{ title: string; severity: string }>;
  human_review_status: string;
  reviewer_note?: string | null;
  mistake_flag?: string | null;
}

export function AdminAiDecisionRoomPage() {
  const [records, setRecords] = useState<DecisionEntry[]>([]);
  const [mistakeHunter, setMistakeHunter] = useState<DecisionEntry[]>([]);
  const [policyNote, setPolicyNote] = useState('');
  const [selected, setSelected] = useState<DecisionEntry | null>(null);
  const [reviewStatus, setReviewStatus] = useState<
    'confirmed_correct' | 'false_positive' | 'false_negative' | 'needs_more_evidence' | 'pending_review'
  >('confirmed_correct');
  const [reviewNote, setReviewNote] = useState('');
  const [submitEval, setSubmitEval] = useState(false);
  const [expectedLabel, setExpectedLabel] = useState<'genuine' | 'fraudulent'>('fraudulent');
  const [loading, setLoading] = useState(true);

  const loadDecisions = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchAiDecisionsApi();
      setRecords(res.records || []);
      setMistakeHunter(res.mistake_hunter || []);
      setPolicyNote(res.approval_policy || '');
      if (res.records?.length && !selected) setSelected(res.records[0]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to load AI Decision Room.');
    } finally {
      setLoading(false);
    }
  }, [selected]);

  useEffect(() => {
    void loadDecisions();
  }, [loadDecisions]);

  const handleReviewSubmit = async () => {
    if (!selected) return;
    try {
      await reviewAiDecisionApi(selected.analysis_id, {
        human_review_status: reviewStatus,
        reviewer_note: reviewNote.trim() || undefined,
        submit_to_eval_dataset: submitEval,
        expected_label: submitEval ? expectedLabel : undefined,
      });
      toast.success(
        submitEval
          ? 'Human review recorded and case queued into AI Evaluation Studio.'
          : 'Human review recorded.'
      );
      setReviewNote('');
      setSubmitEval(false);
      void loadDecisions();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to save review.');
    }
  };

  return (
    <DashboardLayout
      role="admin"
      title="AI Decision Room"
      subtitle="Model decision explainability, Mistake Hunter edge-case triage, and evaluation dataset curation"
    >
      <div className="space-y-6">
        <CommandSectionHeader
          eyebrow="EXPLAINABILITY & MISTAKE HUNTER"
          title="AI Prediction Review Desk"
          description="Audit prediction rationales, detect potential false positives or borderline calls, and submit curated cases for evaluation without automatic production retraining."
          onRefresh={() => void loadDecisions()}
          loading={loading}
        />

        {policyNote && (
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] px-4 py-2.5 text-xs text-[var(--text-secondary)]">
            <strong>Governance Policy:</strong> {policyNote}
          </div>
        )}

        {/* Mistake Hunter Highlight Strip */}
        <Card className="p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-[#F59E0B]" />
              <h3 className="text-sm font-bold text-[var(--text-primary)]">
                AI Mistake Hunter Queue ({mistakeHunter.length} flagged for human review)
              </h3>
            </div>
            <Badge variant="medium">Borderline / Low-Signal / Reviewer-Flagged</Badge>
          </div>
          {mistakeHunter.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)]">
              No borderline or conflicting predictions flagged currently. Scan postings to populate telemetry.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {mistakeHunter.map((m) => (
                <button
                  key={m.analysis_id}
                  type="button"
                  onClick={() => setSelected(m)}
                  className="text-left rounded-lg border border-[#F59E0B]/35 bg-[#F59E0B]/10 p-3 text-xs hover:border-[#F59E0B] cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[var(--text-primary)] truncate">
                      {m.job_title}
                    </span>
                    <Badge variant="medium" className="font-mono">
                      Score {m.risk_score}
                    </Badge>
                  </div>
                  <p className="mt-1 text-[11px] text-[#FCD34D]">{m.mistake_flag}</p>
                </button>
              ))}
            </div>
          )}
        </Card>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Prediction List */}
          <Card className="lg:col-span-6 p-4 space-y-2.5 max-h-[480px] overflow-y-auto">
            {records.length === 0 ? (
              <p className="py-8 text-center text-xs text-[var(--text-muted)]">
                No scanned job records in this session yet. Run a scan via Scan a Job to inspect explainability.
              </p>
            ) : (
              records.map((r) => (
                <button
                  key={r.analysis_id}
                  type="button"
                  onClick={() => setSelected(r)}
                  className={`w-full text-left rounded-lg border p-3 transition-colors cursor-pointer ${
                    selected?.analysis_id === r.analysis_id
                      ? 'border-[#E11D48] bg-[#BE123C]/15'
                      : 'border-[var(--border-subtle)] bg-[var(--surface-bg)]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[var(--text-primary)] truncate">
                        {r.job_title}
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)]">
                        {r.company_name} · {r.model_name}
                      </p>
                    </div>
                    <Badge variant={r.risk_level === 'High' ? 'high' : r.risk_level === 'Medium' ? 'medium' : 'low'}>
                      {r.prediction} ({r.risk_score})
                    </Badge>
                  </div>
                  <p className="mt-1 font-mono text-[10px] text-[var(--text-muted)]">
                    Review: {r.human_review_status.replace(/_/g, ' ')}
                  </p>
                </button>
              ))
            )}
          </Card>

          {/* Adjudication Panel */}
          <Card className="lg:col-span-6 p-5 space-y-4">
            {!selected ? (
              <p className="text-xs text-[var(--text-muted)]">Select a scanned prediction to audit.</p>
            ) : (
              <>
                <div className="flex items-start justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <Cpu className="h-4 w-4 text-[#FB7185]" />
                      <span className="font-mono text-xs font-bold text-[#FB7185]">
                        {selected.analysis_id}
                      </span>
                    </div>
                    <h3 className="mt-1 text-sm font-bold text-[var(--text-primary)]">
                      {selected.job_title}
                    </h3>
                    <p className="text-[11px] text-[var(--text-muted)]">{selected.confidence_note}</p>
                  </div>
                  <Button asChild variant="outline" size="sm">
                    <Link to={`/admin/black-box/${encodeURIComponent(selected.analysis_id)}`}>
                      Black Box <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                  </Button>
                </div>

                <p className="text-xs text-[var(--text-secondary)]">{selected.explanation}</p>

                <div className="space-y-3 border-t border-[var(--border-subtle)] pt-3">
                  <label className="block font-mono text-[10px] uppercase text-[var(--text-muted)]">
                    Human Review Adjudication
                  </label>
                  <select
                    value={reviewStatus}
                    onChange={(e) =>
                      setReviewStatus(e.target.value as typeof reviewStatus)
                    }
                    className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-bg)] px-3 text-xs text-[var(--text-primary)]"
                  >
                    <option value="confirmed_correct">Confirmed Correct</option>
                    <option value="false_positive">Potential False Positive</option>
                    <option value="false_negative">Potential False Negative</option>
                    <option value="needs_more_evidence">Needs More Evidence</option>
                    <option value="pending_review">Pending Review</option>
                  </select>

                  <input
                    type="text"
                    value={reviewNote}
                    onChange={(e) => setReviewNote(e.target.value)}
                    placeholder="Reviewer justification note..."
                    className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-bg)] px-3 text-xs text-[var(--text-primary)]"
                  />

                  <label className="flex items-center gap-2 text-xs text-[var(--text-secondary)] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={submitEval}
                      onChange={(e) => setSubmitEval(e.target.checked)}
                    />
                    <span>Submit reviewed case to AI Evaluation Studio dataset</span>
                  </label>

                  {submitEval && (
                    <select
                      value={expectedLabel}
                      onChange={(e) => setExpectedLabel(e.target.value as 'genuine' | 'fraudulent')}
                      className="h-9 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-bg)] px-3 text-xs text-[var(--text-primary)]"
                    >
                      <option value="fraudulent">Expected Ground Truth: Fraudulent</option>
                      <option value="genuine">Expected Ground Truth: Genuine</option>
                    </select>
                  )}

                  <Button type="button" variant="primary" size="sm" onClick={() => void handleReviewSubmit()}>
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <Send className="h-3.5 w-3.5" />
                    <span>Save Human Review</span>
                  </Button>
                </div>
              </>
            )}
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}
