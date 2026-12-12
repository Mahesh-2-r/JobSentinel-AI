import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Box,
  Download,
  FileText,
  PlusCircle,
  ShieldAlert,
} from 'lucide-react';
import { toast } from 'sonner';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  CommandSectionHeader,
  DataOriginBadge,
  downloadTextFile,
} from '@/components/admin/AdminCommandPrimitives';
import {
  addCaseEvidenceApi,
  addCaseNoteApi,
  createCaseApi,
  fetchBlackBoxDossierApi,
  fetchCasesApi,
  updateCaseApi,
  type BlackBoxDossierDTO,
} from '@/services/adminIntel.service';
import { fetchAdminJobsViaApi } from '@/services/platform.service';

export function AdminBlackBoxPage() {
  const { id } = useParams<{ id?: string }>();
  const navigate = useNavigate();

  const [candidates, setCandidates] = useState<Array<{ id: string; label: string }>>([]);
  const [selectedId, setSelectedId] = useState<string>(id || 'CASE-2026-104');
  const [dossier, setDossier] = useState<BlackBoxDossierDTO | null>(null);
  const [loading, setLoading] = useState(true);

  const [newNote, setNewNote] = useState('');
  const [evLabel, setEvLabel] = useState('');
  const [evSource, setEvSource] = useState('');
  const [evDetails, setEvDetails] = useState('');
  const [finalDecision, setFinalDecision] = useState('');

  useEffect(() => {
    if (id) setSelectedId(id);
  }, [id]);

  const loadDirectory = useCallback(async () => {
    try {
      const [jobsRes, casesRes] = await Promise.all([
        fetchAdminJobsViaApi({ limit: 40 }),
        fetchCasesApi(),
      ]);
      const opts: Array<{ id: string; label: string }> = [];
      for (const j of jobsRes.items) {
        opts.push({
          id: j.analysis_id,
          label: `[SCAN] ${j.job_title} (${j.fraud_risk_score}/100)`,
        });
      }
      for (const c of casesRes) {
        opts.push({
          id: c.case_id,
          label: `[CASE] ${c.case_id} — ${c.job_title}`,
        });
      }
      setCandidates(opts);
    } catch {
      // Fallback safely to seeded ID
    }
  }, []);

  const loadDossier = useCallback(async (targetId: string) => {
    setLoading(true);
    try {
      const res = await fetchBlackBoxDossierApi(targetId);
      setDossier(res);
      setFinalDecision(res.case_record?.final_decision || '');
    } catch (err) {
      setDossier(null);
      toast.error(err instanceof Error ? err.message : 'Unable to load Black Box dossier.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDirectory();
  }, [loadDirectory]);

  useEffect(() => {
    void loadDossier(selectedId);
  }, [selectedId, loadDossier]);

  const ensureLinkedCase = async (): Promise<string | null> => {
    if (dossier?.case_record) return dossier.case_record.case_id;
    if (!dossier) return null;
    const created = await createCaseApi({
      job_title: dossier.job_title,
      company_name: dossier.company_name,
      severity: dossier.ai_assessment.fraud_risk_score >= 65 ? 'High' : 'Medium',
      risk_score: dossier.ai_assessment.fraud_risk_score,
      assigned_investigator: 'Security Operations Lead',
    });
    return created.case_id;
  };

  const handleAddNote = async () => {
    if (!newNote.trim()) return;
    try {
      const cid = await ensureLinkedCase();
      if (!cid) return;
      await addCaseNoteApi(cid, newNote.trim());
      setNewNote('');
      toast.success('Forensic note saved to Black Box timeline.');
      void loadDossier(selectedId);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to add note.');
    }
  };

  const handleAttachEvidence = async () => {
    if (!evLabel.trim() || !evDetails.trim()) {
      toast.error('Provide evidence label and details.');
      return;
    }
    try {
      const cid = await ensureLinkedCase();
      if (!cid) return;
      await addCaseEvidenceApi(cid, {
        label: evLabel.trim(),
        source: evSource.trim() || 'Investigator Upload',
        details: evDetails.trim(),
      });
      setEvLabel('');
      setEvSource('');
      setEvDetails('');
      toast.success('Evidence item added to forensic dossier.');
      void loadDossier(selectedId);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to attach evidence.');
    }
  };

  const handleSaveDecision = async () => {
    if (!finalDecision.trim()) return;
    try {
      const cid = await ensureLinkedCase();
      if (!cid) return;
      await updateCaseApi(cid, {
        final_decision: finalDecision.trim(),
        status: 'Closed',
      });
      toast.success('Final forensic decision recorded.');
      void loadDossier(selectedId);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to save decision.');
    }
  };

  const handleExportReport = () => {
    if (!dossier) return;
    downloadTextFile(
      `blackbox-${dossier.item_id}.json`,
      JSON.stringify(dossier, null, 2)
    );
    toast.success(`Exported forensic dossier (${dossier.item_id}).`);
  };

  return (
    <DashboardLayout
      role="admin"
      title="The Black Box"
      subtitle="Unified digital forensic investigation workspace consolidating submission telemetry, AI signals, DNA matches, and audit timeline"
    >
      <div className="space-y-5">
        <CommandSectionHeader
          eyebrow="DIGITAL FORENSICS FILE"
          title="The Black Box — Forensic Dossier"
          description="Select any live job scan or investigation case to audit every signal, entity link, salary check, and decision timeline."
          onRefresh={() => void loadDossier(selectedId)}
          loading={loading}
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Select record to open in The Black Box"
                value={selectedId}
                onChange={(e) => {
                  setSelectedId(e.target.value);
                  navigate(`/admin/black-box/${encodeURIComponent(e.target.value)}`);
                }}
                className="h-9 max-w-[280px] rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] px-3 text-xs text-[var(--text-primary)]"
              >
                {candidates.length === 0 && (
                  <option value="CASE-2026-104">CASE-2026-104</option>
                )}
                {candidates.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>

              <Button
                type="button"
                variant="primary"
                size="sm"
                disabled={!dossier}
                onClick={handleExportReport}
              >
                <Download className="h-3.5 w-3.5" />
                <span>Export Report</span>
              </Button>
            </div>
          }
        />

        {!dossier ? (
          <Card className="p-10 text-center text-xs text-[var(--text-muted)]">
            {loading ? 'Loading forensic dossier...' : 'Select a record from the dropdown above.'}
          </Card>
        ) : (
          <div className="space-y-4">
            {/* Case Header Banner */}
            <Card className="p-5 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Box className="h-4 w-4 text-[#FB7185]" />
                  <span className="font-mono text-xs font-bold text-[#FB7185]">
                    {dossier.item_id}
                  </span>
                  <DataOriginBadge origin={dossier.data_origin} />
                  {dossier.case_record && (
                    <Badge variant="neutral">{dossier.case_record.status}</Badge>
                  )}
                </div>
                <h3 className="text-lg font-bold text-[var(--text-primary)]">
                  {dossier.job_title}
                </h3>
                <p className="text-xs text-[var(--text-secondary)]">
                  {dossier.company_name} · Indexed {new Date(dossier.created_at).toLocaleString()}
                </p>
              </div>

              <div className="flex items-center gap-4">
                <div className="text-right">
                  <span className="block font-mono text-[10px] uppercase text-[var(--text-muted)]">
                    Derived Risk Score
                  </span>
                  <span className="font-mono text-2xl font-extrabold text-[#FB7185] tabular-nums">
                    {dossier.ai_assessment.fraud_risk_score}/100
                  </span>
                </div>
                <Badge
                  variant={
                    dossier.ai_assessment.fraud_risk_score >= 65
                      ? 'high'
                      : dossier.ai_assessment.fraud_risk_score >= 30
                        ? 'medium'
                        : 'low'
                  }
                >
                  {dossier.ai_assessment.prediction}
                </Badge>
              </div>
            </Card>

            {/* 6 Forensic Tabs */}
            <Tabs defaultValue="overview" className="space-y-4">
              <TabsList className="flex-wrap">
                <TabsTrigger value="overview">Overview</TabsTrigger>
                <TabsTrigger value="evidence">
                  Evidence ({(dossier.case_record?.evidence.length ?? 0) + dossier.community_reports.length})
                </TabsTrigger>
                <TabsTrigger value="ai">AI Analysis</TabsTrigger>
                <TabsTrigger value="related">
                  Related Cases ({dossier.dna_matches.length})
                </TabsTrigger>
                <TabsTrigger value="notes">
                  Notes ({dossier.case_record?.notes.length ?? 0})
                </TabsTrigger>
                <TabsTrigger value="timeline">
                  Timeline ({dossier.audit_timeline.length})
                </TabsTrigger>
              </TabsList>

              <TabsContent value="overview">
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                  <Card className="p-5 space-y-3 text-xs">
                    <h4 className="font-bold text-sm text-[var(--text-primary)]">
                      Extracted Job & Recruiter Details
                    </h4>
                    <dl className="grid grid-cols-2 gap-2.5">
                      {Object.entries(dossier.extracted_details).map(([k, v]) => (
                        <div key={k} className="rounded-md border border-[var(--border-subtle)] bg-[var(--surface-bg)] p-2.5">
                          <dt className="font-mono text-[10px] uppercase text-[var(--text-muted)]">
                            {k.replace(/_/g, ' ')}
                          </dt>
                          <dd className="mt-0.5 font-semibold text-[var(--text-primary)] truncate">
                            {String(v || 'Not specified')}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </Card>

                  <Card className="p-5 space-y-3 text-xs">
                    <h4 className="font-bold text-sm text-[var(--text-primary)]">
                      Salary Reality & Recruiter Consistency
                    </h4>
                    <p className="text-[var(--text-secondary)]">
                      <strong>Salary Reality:</strong>{' '}
                      {dossier.salary_reality
                        ? `${String(dossier.salary_reality.status)} — ${String(dossier.salary_reality.explanation || '')}`
                        : 'No structured salary benchmark evaluated on this record.'}
                    </p>
                    <p className="text-[var(--text-secondary)]">
                      <strong>Recruiter Dossier:</strong>{' '}
                      {dossier.recruiter_dossier
                        ? `${dossier.recruiter_dossier.status} — ${dossier.recruiter_dossier.consistency_summary}`
                        : 'No linked recruiter identity dossier found.'}
                    </p>
                    <div className="pt-2 border-t border-[var(--border-subtle)] space-y-2">
                      <label className="block font-mono text-[10px] uppercase text-[var(--text-muted)]">
                        Final Investigation Decision
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={finalDecision}
                          onChange={(e) => setFinalDecision(e.target.value)}
                          placeholder="Record confirmed decision..."
                          className="h-9 flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-bg)] px-3 text-xs text-[var(--text-primary)]"
                        />
                        <Button type="button" variant="primary" size="sm" onClick={() => void handleSaveDecision()}>
                          Save Decision
                        </Button>
                      </div>
                    </div>
                  </Card>
                </div>
              </TabsContent>

              <TabsContent value="evidence">
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                  <Card className="lg:col-span-7 p-5 space-y-3">
                    <h4 className="text-sm font-bold text-[var(--text-primary)]">
                      Attached Forensic Evidence & Community Reports
                    </h4>
                    {(dossier.case_record?.evidence || []).map((ev) => (
                      <div key={ev.evidence_id} className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-bg)] p-3 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-[var(--text-primary)]">{ev.label}</span>
                          <Badge variant="neutral">{ev.source}</Badge>
                        </div>
                        <p className="mt-1 text-[var(--text-secondary)]">{ev.details}</p>
                      </div>
                    ))}
                    {dossier.community_reports.map((rep, i) => (
                      <div key={i} className="rounded-lg border border-[#E11D48]/30 bg-[#BE123C]/10 p-3 text-xs">
                        <span className="font-mono text-[10px] text-[#FB7185]">
                          COMMUNITY REPORT {String(rep.report_id)}
                        </span>
                        <p className="mt-1 text-[var(--text-primary)]">{String(rep.details)}</p>
                      </div>
                    ))}
                    {(!dossier.case_record?.evidence.length && !dossier.community_reports.length) && (
                      <p className="text-xs text-[var(--text-muted)]">No additional evidence attached yet.</p>
                    )}
                  </Card>

                  <Card className="lg:col-span-5 p-5 space-y-3">
                    <h4 className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
                      <PlusCircle className="h-4 w-4 text-[#FB7185]" />
                      Attach New Evidence
                    </h4>
                    <input
                      type="text"
                      value={evLabel}
                      onChange={(e) => setEvLabel(e.target.value)}
                      placeholder="Evidence label (e.g. UPI Receipt)"
                      className="h-9 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-bg)] px-3 text-xs text-[var(--text-primary)]"
                    />
                    <input
                      type="text"
                      value={evSource}
                      onChange={(e) => setEvSource(e.target.value)}
                      placeholder="Source (e.g. Student Escalation)"
                      className="h-9 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-bg)] px-3 text-xs text-[var(--text-primary)]"
                    />
                    <textarea
                      rows={3}
                      value={evDetails}
                      onChange={(e) => setEvDetails(e.target.value)}
                      placeholder="Observed details..."
                      className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-bg)] p-2.5 text-xs text-[var(--text-primary)]"
                    />
                    <Button type="button" variant="primary" size="sm" className="w-full" onClick={() => void handleAttachEvidence()}>
                      Attach Evidence
                    </Button>
                  </Card>
                </div>
              </TabsContent>

              <TabsContent value="ai">
                <Card className="p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <ShieldAlert className="h-4 w-4 text-[#FB7185]" />
                      <h4 className="text-sm font-bold text-[var(--text-primary)]">
                        AI Assessment & Red Flags ({dossier.ai_assessment.model_name})
                      </h4>
                    </div>
                    <Badge variant={dossier.ai_assessment.is_demo_fallback ? 'medium' : 'low'}>
                      {dossier.ai_assessment.model_status}
                    </Badge>
                  </div>
                  <p className="text-xs text-[var(--text-secondary)]">
                    {dossier.ai_assessment.explanation}
                  </p>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {dossier.ai_assessment.indicators.map((ind, idx) => (
                      <div key={idx} className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-bg)] p-3 text-xs">
                        <span className="font-bold text-[var(--text-primary)]">{ind.title}</span>
                        <p className="mt-1 text-[var(--text-muted)]">{ind.description}</p>
                      </div>
                    ))}
                  </div>
                </Card>
              </TabsContent>

              <TabsContent value="related">
                <Card className="p-5 space-y-3">
                  <h4 className="text-sm font-bold text-[var(--text-primary)]">
                    Scam DNA Matches & Connected Network Entities
                  </h4>
                  {dossier.dna_matches.map((m) => (
                    <div key={m.pair_id} className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-bg)] p-3 text-xs flex items-center justify-between">
                      <span>{m.source_title} ↔ {m.target_title}</span>
                      <Badge variant="high" className="font-mono">{m.similarity_score}% Match</Badge>
                    </div>
                  ))}
                  {dossier.network_entities.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-2">
                      {dossier.network_entities.map((n) => (
                        <Badge key={n.id} variant="neutral">
                          {n.node_type}: {n.label}
                        </Badge>
                      ))}
                    </div>
                  )}
                </Card>
              </TabsContent>

              <TabsContent value="notes">
                <Card className="p-5 space-y-3">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newNote}
                      onChange={(e) => setNewNote(e.target.value)}
                      placeholder="Add forensic investigation note..."
                      className="h-10 flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-bg)] px-3 text-xs text-[var(--text-primary)]"
                    />
                    <Button type="button" variant="primary" size="sm" onClick={() => void handleAddNote()}>
                      <FileText className="h-3.5 w-3.5" />
                      <span>Save Note</span>
                    </Button>
                  </div>
                  {(dossier.case_record?.notes || []).map((n) => (
                    <div key={n.note_id} className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-bg)] p-3 text-xs">
                      <p className="text-[var(--text-primary)]">{n.content}</p>
                      <p className="mt-1 font-mono text-[10px] text-[var(--text-muted)]">
                        {n.author} · {new Date(n.created_at).toLocaleString()}
                      </p>
                    </div>
                  ))}
                </Card>
              </TabsContent>

              <TabsContent value="timeline">
                <Card className="p-5 space-y-3">
                  {dossier.audit_timeline.map((ev, idx) => (
                    <div key={idx} className="flex items-start gap-3 border-l-2 border-[#E11D48] pl-3 text-xs">
                      <div>
                        <p className="font-bold text-[var(--text-primary)]">{ev.action}</p>
                        <p className="text-[var(--text-secondary)]">{ev.details}</p>
                        <p className="font-mono text-[10px] text-[var(--text-muted)]">
                          {ev.actor} · {new Date(ev.timestamp).toLocaleString()}
                        </p>
                      </div>
                    </div>
                  ))}
                </Card>
              </TabsContent>
            </Tabs>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
