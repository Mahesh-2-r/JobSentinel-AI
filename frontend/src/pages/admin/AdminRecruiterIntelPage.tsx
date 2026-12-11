import { useCallback, useEffect, useState } from 'react';
import { ExternalLink, Globe, Mail, UserCheck } from 'lucide-react';
import { toast } from 'sonner';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  CommandSectionHeader,
  DataOriginBadge,
} from '@/components/admin/AdminCommandPrimitives';
import {
  fetchRecruiterIdentitiesApi,
  updateRecruiterIdentityApi,
  type RecruiterIdentityDTO,
  type RecruiterVerificationStatus,
} from '@/services/adminIntel.service';

export function AdminRecruiterIntelPage() {
  const [recruiters, setRecruiters] = useState<RecruiterIdentityDTO[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [status, setStatus] = useState<RecruiterVerificationStatus>('Under investigation');
  const [careersUrl, setCareersUrl] = useState('');
  const [note, setNote] = useState('');
  const [attachment, setAttachment] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadRecruiters = useCallback(async () => {
    setLoading(true);
    try {
      const list = await fetchRecruiterIdentitiesApi();
      setRecruiters(list);
      const active = list.find((r) => r.recruiter_id === selectedId) || list[0] || null;
      if (active) {
        setSelectedId(active.recruiter_id);
        setStatus(active.status);
        setCareersUrl(active.official_careers_page || '');
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to load recruiter dossiers.');
    } finally {
      setLoading(false);
    }
  }, [selectedId]);

  useEffect(() => {
    void loadRecruiters();
  }, [loadRecruiters]);

  const active = recruiters.find((r) => r.recruiter_id === selectedId) ?? null;

  const handleSelect = (rec: RecruiterIdentityDTO) => {
    setSelectedId(rec.recruiter_id);
    setStatus(rec.status);
    setCareersUrl(rec.official_careers_page || '');
    setNote('');
    setAttachment('');
  };

  const handleSave = async () => {
    if (!active) return;
    setSaving(true);
    try {
      const updated = await updateRecruiterIdentityApi(active.recruiter_id, {
        status,
        official_careers_page: careersUrl,
        note: note.trim() || undefined,
        evidence_attachment: attachment.trim() || undefined,
      });
      setRecruiters((prev) =>
        prev.map((r) => (r.recruiter_id === updated.recruiter_id ? updated : r))
      );
      setNote('');
      setAttachment('');
      toast.success(`Recruiter dossier updated (${updated.status}).`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to update verification.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout
      role="admin"
      title="Recruiter Identity Investigation"
      subtitle="Inspect claimed corporate domains, webmail mismatches, official careers pages, and verification evidence"
    >
      <div className="space-y-6">
        <CommandSectionHeader
          eyebrow="IDENTITY VERIFICATION DESK"
          title="Recruiter Verification & Domain Consistency"
          description="Statuses distinguish verified evidence from unresolved claims — never mark an account verified without documented proof."
          onRefresh={() => void loadRecruiters()}
          loading={loading}
        />

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Directory */}
          <Card className="lg:col-span-5 p-4 space-y-2.5">
            {recruiters.map((r) => {
              const badgeVar =
                r.status === 'Verified with evidence'
                  ? 'low'
                  : r.status === 'Mismatch detected'
                    ? 'high'
                    : 'medium';
              return (
                <button
                  key={r.recruiter_id}
                  type="button"
                  onClick={() => handleSelect(r)}
                  className={`w-full text-left rounded-lg border p-3.5 transition-colors cursor-pointer ${
                    r.recruiter_id === active?.recruiter_id
                      ? 'border-[#E11D48] bg-[#BE123C]/15'
                      : 'border-[var(--border-subtle)] bg-[var(--surface-bg)]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[var(--text-primary)] truncate">
                        {r.recruiter_name}
                      </p>
                      <p className="text-[11px] text-[var(--text-secondary)] truncate">
                        {r.claimed_company}
                      </p>
                      <p className="font-mono text-[10px] text-[var(--text-muted)] truncate mt-0.5">
                        {r.email_address}
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-1 shrink-0">
                      <Badge variant={badgeVar} className="text-[10px]">
                        {r.status}
                      </Badge>
                      <DataOriginBadge origin={r.data_origin} />
                    </div>
                  </div>
                </button>
              );
            })}
          </Card>

          {/* Inspector & Verification Update */}
          <Card className="lg:col-span-7 p-5 space-y-4">
            {!active ? (
              <p className="text-xs text-[var(--text-muted)]">Select a recruiter dossier.</p>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
                  <div className="flex items-center gap-2">
                    <UserCheck className="h-4 w-4 text-[#FB7185]" />
                    <h3 className="text-sm font-bold text-[var(--text-primary)]">
                      {active.recruiter_name} · {active.claimed_company}
                    </h3>
                  </div>
                  <Badge variant="neutral" className="font-mono text-[10px]">
                    {active.recruiter_id}
                  </Badge>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
                  <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-bg)] p-3 space-y-1">
                    <span className="inline-flex items-center gap-1 font-mono text-[10px] uppercase text-[var(--text-muted)]">
                      <Mail className="h-3 w-3" /> Email & Domain
                    </span>
                    <p className="font-mono font-semibold text-[var(--text-primary)]">
                      {active.email_address}
                    </p>
                    <p className="text-[11px] text-[var(--text-muted)]">
                      Extracted domain: {active.email_domain}
                    </p>
                  </div>

                  <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-bg)] p-3 space-y-1">
                    <span className="inline-flex items-center gap-1 font-mono text-[10px] uppercase text-[var(--text-muted)]">
                      <Globe className="h-3 w-3" /> Website & Careers
                    </span>
                    <p className="truncate text-[var(--text-primary)]">
                      {active.company_website || 'No corporate website on file'}
                    </p>
                    {active.official_careers_page && (
                      <a
                        href={active.official_careers_page}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] text-[#FB7185] hover:underline"
                      >
                        Official Careers Link <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                </div>

                <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-3 text-xs text-[var(--text-secondary)]">
                  <span className="font-bold text-[var(--text-primary)]">Consistency Assessment: </span>
                  {active.consistency_summary}
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <label className="block font-mono text-[10px] uppercase text-[var(--text-muted)]">
                      Verification Status
                    </label>
                    <select
                      value={status}
                      onChange={(e) => setStatus(e.target.value as RecruiterVerificationStatus)}
                      className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-bg)] px-3 text-xs text-[var(--text-primary)]"
                    >
                      <option value="Verified with evidence">Verified with evidence</option>
                      <option value="Mismatch detected">Mismatch detected</option>
                      <option value="Unable to verify">Unable to verify</option>
                      <option value="Under investigation">Under investigation</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="block font-mono text-[10px] uppercase text-[var(--text-muted)]">
                      Official Careers Page URL
                    </label>
                    <input
                      type="url"
                      value={careersUrl}
                      onChange={(e) => setCareersUrl(e.target.value)}
                      placeholder="https://company.com/careers"
                      className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-bg)] px-3 text-xs text-[var(--text-primary)]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <input
                    type="text"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Add verification note..."
                    className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-bg)] px-3 text-xs text-[var(--text-primary)]"
                  />
                  <input
                    type="text"
                    value={attachment}
                    onChange={(e) => setAttachment(e.target.value)}
                    placeholder="Evidence reference filename / URL..."
                    className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-bg)] px-3 text-xs text-[var(--text-primary)]"
                  />
                </div>

                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  disabled={saving}
                  onClick={() => void handleSave()}
                >
                  Save Recruiter Verification Update
                </Button>

                {active.history.length > 0 && (
                  <div className="border-t border-[var(--border-subtle)] pt-3 space-y-1.5">
                    <p className="font-mono text-[10px] uppercase text-[var(--text-muted)]">
                      Verification History
                    </p>
                    {active.history.slice(0, 4).map((h, i) => (
                      <div key={i} className="text-[11px] text-[var(--text-secondary)]">
                        <span className="font-mono text-[#FB7185]">{h.action}</span> · {h.details} ({h.actor})
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}
