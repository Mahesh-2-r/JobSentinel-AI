import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Archive, BellRing, CheckCircle2, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  CommandSectionHeader,
  DataOriginBadge,
  SeverityBadge,
} from '@/components/admin/AdminCommandPrimitives';
import {
  createSafetyAlertApi,
  fetchAdminSafetyAlertsApi,
  updateSafetyAlertApi,
  type CaseSeverity,
  type SafetyAlertDTO,
} from '@/services/adminIntel.service';

export function AdminSafetyAlertsPage() {
  const [alerts, setAlerts] = useState<SafetyAlertDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);

  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [severity, setSeverity] = useState<CaseSeverity>('High');
  const [categories, setCategories] = useState('Internships, Remote Roles');
  const [evidence, setEvidence] = useState('');

  const loadAlerts = useCallback(async () => {
    setLoading(true);
    try {
      const list = await fetchAdminSafetyAlertsApi();
      setAlerts(list);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to fetch safety alerts.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAlerts();
  }, [loadAlerts]);

  const handlePublish = async (e: FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 4 || summary.trim().length < 10) {
      toast.error('Provide alert title and full warning details.');
      return;
    }
    try {
      const created = await createSafetyAlertApi({
        title: title.trim(),
        summary: summary.trim(),
        severity,
        affected_categories: categories
          .split(',')
          .map((c) => c.trim())
          .filter(Boolean),
        supporting_evidence: evidence.trim() || 'Corroborated moderation findings.',
      });
      setAlerts((prev) => [created, ...prev]);
      setCreateOpen(false);
      setTitle('');
      setSummary('');
      setEvidence('');
      toast.success('Safety Alert published live to student Safety Guidelines.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to publish alert.');
    }
  };

  const handleToggleArchive = async (alert: SafetyAlertDTO) => {
    const nextStatus = alert.status === 'published' ? 'archived' : 'published';
    try {
      const updated = await updateSafetyAlertApi(alert.alert_id, { status: nextStatus });
      setAlerts((prev) =>
        prev.map((a) => (a.alert_id === updated.alert_id ? updated : a))
      );
      toast.success(`Alert marked ${nextStatus}.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to update alert.');
    }
  };

  return (
    <DashboardLayout
      role="admin"
      title="Safety Alerts Publisher"
      subtitle="Publish confirmed scam advisories visible directly to students across Safety Guidelines"
    >
      <div className="space-y-6">
        <CommandSectionHeader
          eyebrow="PUBLIC STUDENT PROTECTION"
          title="Safety Advisories & Confirmed Warnings"
          description="Published alerts automatically appear on the ordinary Job Seeker Safety Guidelines portal."
          onRefresh={() => void loadAlerts()}
          loading={loading}
          actions={
            <Button type="button" variant="primary" size="sm" onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" />
              <span>Publish Safety Alert</span>
            </Button>
          }
        />

        <div className="space-y-3">
          {alerts.map((al) => (
            <Card key={al.alert_id} className="p-5 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <BellRing className="h-4 w-4 text-[#FB7185]" />
                    <span className="font-mono text-xs font-bold text-[#FB7185]">
                      {al.alert_id}
                    </span>
                    <SeverityBadge severity={al.severity} />
                    <DataOriginBadge origin={al.data_origin} />
                    <Badge variant={al.status === 'published' ? 'low' : 'neutral'}>
                      {al.status}
                    </Badge>
                  </div>
                  <h3 className="text-base font-bold text-[var(--text-primary)]">{al.title}</h3>
                </div>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void handleToggleArchive(al)}
                >
                  {al.status === 'published' ? (
                    <>
                      <Archive className="h-3.5 w-3.5" />
                      <span>Archive</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#10B981]" />
                      <span>Republish</span>
                    </>
                  )}
                </Button>
              </div>

              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">{al.summary}</p>

              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--text-muted)] border-t border-[var(--border-subtle)] pt-2.5">
                <div className="flex flex-wrap gap-1.5">
                  {al.affected_categories.map((cat) => (
                    <Badge key={cat} variant="neutral" className="text-[10px]">
                      {cat}
                    </Badge>
                  ))}
                </div>
                <span className="font-mono">
                  Evidence: {al.supporting_evidence} · By {al.published_by}
                </span>
              </div>
            </Card>
          ))}
        </div>
      </div>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Publish Confirmed Safety Alert</DialogTitle>
            <DialogDescription>
              Published advisories are surfaced to students in Safety Guidelines.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handlePublish} className="space-y-3">
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Alert headline *"
              className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-bg)] px-3 text-xs text-[var(--text-primary)]"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={severity}
                onChange={(e) => setSeverity(e.target.value as CaseSeverity)}
                className="h-10 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-bg)] px-3 text-xs text-[var(--text-primary)]"
              >
                <option value="Critical">Critical</option>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
              <input
                type="text"
                value={categories}
                onChange={(e) => setCategories(e.target.value)}
                placeholder="Categories (comma separated)"
                className="h-10 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-bg)] px-3 text-xs text-[var(--text-primary)]"
              />
            </div>
            <textarea
              rows={3}
              required
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Clear student warning guidance *"
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-bg)] p-3 text-xs text-[var(--text-primary)]"
            />
            <input
              type="text"
              value={evidence}
              onChange={(e) => setEvidence(e.target.value)}
              placeholder="Supporting case or report reference"
              className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-bg)] px-3 text-xs text-[var(--text-primary)]"
            />
            <Button type="submit" variant="primary" size="md" className="w-full">
              Publish Alert
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}
