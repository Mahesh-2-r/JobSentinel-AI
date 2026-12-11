import { useCallback, useEffect, useState } from 'react';
import { PhoneCall, ShieldAlert } from 'lucide-react';
import { toast } from 'sonner';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  CommandSectionHeader,
  DataOriginBadge,
  SeverityBadge,
} from '@/components/admin/AdminCommandPrimitives';
import {
  fetchStudentIncidentsApi,
  updateStudentIncidentApi,
  type CaseSeverity,
  type StudentIncidentDTO,
} from '@/services/adminIntel.service';

export function AdminIncidentsPage() {
  const [incidents, setIncidents] = useState<StudentIncidentDTO[]>([]);
  const [selected, setSelected] = useState<StudentIncidentDTO | null>(null);
  const [priority, setPriority] = useState<CaseSeverity>('High');
  const [status, setStatus] = useState<'New' | 'Triaged' | 'Guidance Sent' | 'Closed'>('Triaged');
  const [guidance, setGuidance] = useState('');
  const [loading, setLoading] = useState(true);

  const loadIncidents = useCallback(async () => {
    setLoading(true);
    try {
      const list = await fetchStudentIncidentsApi();
      setIncidents(list);
      if (list.length > 0 && !selected) {
        setSelected(list[0]);
        setPriority(list[0].priority);
        setStatus(list[0].status);
        setGuidance(list[0].guidance_issued || '');
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to fetch student incidents.');
    } finally {
      setLoading(false);
    }
  }, [selected]);

  useEffect(() => {
    void loadIncidents();
  }, [loadIncidents]);

  const handleSave = async () => {
    if (!selected) return;
    try {
      const updated = await updateStudentIncidentApi(selected.incident_id, {
        priority,
        status,
        guidance_issued: guidance.trim() || undefined,
      });
      setIncidents((prev) =>
        prev.map((i) => (i.incident_id === updated.incident_id ? updated : i))
      );
      setSelected(updated);
      toast.success(`Updated incident ${updated.incident_id}.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not update incident.');
    }
  };

  return (
    <DashboardLayout
      role="admin"
      title="Student Incident Response Center"
      subtitle="Anonymized triage, urgent cybercrime escalation guidance, and PII/financial safety response"
    >
      <div className="space-y-6">
        <CommandSectionHeader
          eyebrow="PROTECT · ANONYMIZED STUDENT TRIAGE"
          title="Incident Escalation & Protection Desk"
          description="Triage student-reported financial transfers, leaked OTP/KYC documents, and phishing links without storing sensitive personal banking credentials."
          onRefresh={() => void loadIncidents()}
          loading={loading}
        />

        {/* India Cybercrime Official Guidance Banner */}
        <Card className="p-4 border-[#E11D48]/35 bg-[#BE123C]/12 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5 text-xs">
            <PhoneCall className="h-4 w-4 text-[#FB7185] shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-[var(--text-primary)]">
                India Official Financial &amp; Cybercrime Reporting Guidance
              </p>
              <p className="text-[var(--text-secondary)]">
                Advise affected students to call National Cybercrime Helpline <strong>1930</strong> immediately, report on{' '}
                <strong>cybercrime.gov.in</strong>, and notify their bank. ScamShield AI provides triage &amp; advisory support only and cannot directly recover transferred money.
              </p>
            </div>
          </div>
          <Badge variant="high" className="shrink-0">Helpline: 1930</Badge>
        </Card>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <Card className="lg:col-span-6 p-4 space-y-2.5">
            {incidents.map((inc) => (
              <button
                key={inc.incident_id}
                type="button"
                onClick={() => {
                  setSelected(inc);
                  setPriority(inc.priority);
                  setStatus(inc.status);
                  setGuidance(inc.guidance_issued || '');
                }}
                className={`w-full text-left rounded-lg border p-3.5 transition-colors cursor-pointer ${
                  selected?.incident_id === inc.incident_id
                    ? 'border-[#E11D48] bg-[#BE123C]/15'
                    : 'border-[var(--border-subtle)] bg-[var(--surface-bg)]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11px] font-bold text-[#FB7185]">
                        {inc.incident_id}
                      </span>
                      <DataOriginBadge origin={inc.data_origin} />
                    </div>
                    <p className="mt-1 text-xs font-bold text-[var(--text-primary)]">
                      {inc.category}
                    </p>
                    <p className="text-[11px] text-[var(--text-muted)]">
                      {inc.anonymized_student_ref} · Handle: {inc.company_or_handle}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <SeverityBadge severity={inc.priority} />
                    <Badge variant="neutral" className="text-[10px]">
                      {inc.status}
                    </Badge>
                  </div>
                </div>
              </button>
            ))}
          </Card>

          <Card className="lg:col-span-6 p-5 space-y-4">
            {!selected ? (
              <p className="text-xs text-[var(--text-muted)]">Select an incident to triage.</p>
            ) : (
              <>
                <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
                  <div className="flex items-center gap-2">
                    <ShieldAlert className="h-4 w-4 text-[#FB7185]" />
                    <h3 className="text-sm font-bold text-[var(--text-primary)]">
                      {selected.incident_id} — {selected.category}
                    </h3>
                  </div>
                  <Badge variant="neutral">{selected.anonymized_student_ref}</Badge>
                </div>

                <p className="text-xs text-[var(--text-secondary)]">{selected.summary}</p>

                <div className="grid grid-cols-2 gap-3">
                  <select
                    aria-label="Incident priority"
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as CaseSeverity)}
                    className="h-10 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-bg)] px-3 text-xs text-[var(--text-primary)]"
                  >
                    <option value="Critical">Critical</option>
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>

                  <select
                    aria-label="Incident status"
                    value={status}
                    onChange={(e) =>
                      setStatus(e.target.value as 'New' | 'Triaged' | 'Guidance Sent' | 'Closed')
                    }
                    className="h-10 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-bg)] px-3 text-xs text-[var(--text-primary)]"
                  >
                    <option value="New">New</option>
                    <option value="Triaged">Triaged</option>
                    <option value="Guidance Sent">Guidance Sent</option>
                    <option value="Closed">Closed</option>
                  </select>
                </div>

                <textarea
                  rows={4}
                  value={guidance}
                  onChange={(e) => setGuidance(e.target.value)}
                  placeholder="Enter protective safety steps issued to applicant (avoid collecting sensitive financial credentials)..."
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-bg)] p-3 text-xs text-[var(--text-primary)]"
                />

                <Button type="button" variant="primary" size="sm" onClick={() => void handleSave()}>
                  Save Incident Triage &amp; Guidance
                </Button>
              </>
            )}
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}
