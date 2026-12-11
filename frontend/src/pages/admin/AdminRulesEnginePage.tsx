import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Plus, Sliders } from 'lucide-react';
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
  SeverityBadge,
} from '@/components/admin/AdminCommandPrimitives';
import {
  createDetectionRuleApi,
  fetchDetectionRulesApi,
  updateDetectionRuleApi,
  type CaseSeverity,
  type DetectionRuleDTO,
} from '@/services/adminIntel.service';

export function AdminRulesEnginePage() {
  const [rules, setRules] = useState<DetectionRuleDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);

  const [name, setName] = useState('');
  const [category, setCategory] = useState('Financial Fraud');
  const [desc, setDesc] = useState('');
  const [severity, setSeverity] = useState<CaseSeverity>('High');
  const [weight, setWeight] = useState('25');
  const [keywords, setKeywords] = useState('');

  const loadRules = useCallback(async () => {
    setLoading(true);
    try {
      const list = await fetchDetectionRulesApi();
      setRules(list);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to fetch detection rules.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRules();
  }, [loadRules]);

  const handleToggleEnabled = async (rule: DetectionRuleDTO) => {
    try {
      const updated = await updateDetectionRuleApi(rule.rule_id, {
        enabled: !rule.enabled,
      });
      setRules((prev) => prev.map((r) => (r.rule_id === updated.rule_id ? updated : r)));
      toast.success(`Rule "${updated.name}" ${updated.enabled ? 'enabled' : 'disabled'}.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update rule.');
    }
  };

  const handleChangeSeverity = async (rule: DetectionRuleDTO, nextSeverity: CaseSeverity) => {
    try {
      const updated = await updateDetectionRuleApi(rule.rule_id, { severity: nextSeverity });
      setRules((prev) => prev.map((r) => (r.rule_id === updated.rule_id ? updated : r)));
      toast.success(`Severity updated to ${nextSeverity}.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update severity.');
    }
  };

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 3 || desc.trim().length < 5) {
      toast.error('Enter rule name and description.');
      return;
    }
    try {
      const created = await createDetectionRuleApi({
        name: name.trim(),
        category,
        description: desc.trim(),
        severity,
        score_weight: Number(weight) || 15,
        keywords: keywords
          .split(',')
          .map((k) => k.trim())
          .filter(Boolean),
      });
      setRules((prev) => [created, ...prev]);
      setCreateOpen(false);
      setName('');
      setDesc('');
      setKeywords('');
      toast.success(`Created detection rule ${created.rule_id}.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not create rule.');
    }
  };

  return (
    <DashboardLayout
      role="admin"
      title="Detection Rules Engine"
      subtitle="Configure deterministic heuristic rules independently from the AI prediction layer"
    >
      <div className="space-y-6">
        <CommandSectionHeader
          eyebrow="HEURISTIC GOVERNANCE"
          title="Rule-Based Fraud Detection Parameters"
          description="Rule-based triggers remain strictly separated from trained ML outputs so analysts can inspect both independently."
          onRefresh={() => void loadRules()}
          loading={loading}
          actions={
            <Button type="button" variant="primary" size="sm" onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" />
              <span>Create Rule</span>
            </Button>
          }
        />

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {rules.map((r) => (
            <Card key={r.rule_id} className="p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="font-mono text-[10px] font-bold text-[#FB7185]">
                    {r.rule_id} · {r.category}
                  </span>
                  <h3 className="text-sm font-bold text-[var(--text-primary)]">{r.name}</h3>
                </div>
                <SeverityBadge severity={r.severity} />
              </div>

              <p className="text-xs text-[var(--text-secondary)]">{r.description}</p>

              <div className="flex flex-wrap gap-1.5">
                {r.keywords.map((kw) => (
                  <Badge key={kw} variant="neutral" className="font-mono text-[10px]">
                    {kw}
                  </Badge>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3">
                <div className="flex items-center gap-2">
                  <select
                    aria-label={`Severity for ${r.name}`}
                    value={r.severity}
                    onChange={(e) => void handleChangeSeverity(r, e.target.value as CaseSeverity)}
                    className="h-8 rounded-md border border-[var(--border-subtle)] bg-[var(--surface-bg)] px-2 text-xs text-[var(--text-primary)]"
                  >
                    <option value="Critical">Critical</option>
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                  <span className="font-mono text-[11px] text-[var(--text-muted)]">
                    Weight +{r.score_weight}
                  </span>
                </div>

                <Button
                  type="button"
                  variant={r.enabled ? 'primary' : 'outline'}
                  size="sm"
                  onClick={() => void handleToggleEnabled(r)}
                >
                  {r.enabled ? 'Enabled' : 'Disabled'}
                </Button>
              </div>
            </Card>
          ))}
        </div>
      </div>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Sliders className="h-4 w-4 text-[#FB7185]" />
              New Detection Rule
            </DialogTitle>
            <DialogDescription>
              Define a deterministic rule pattern tracked alongside audit history.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-3">
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Rule title *"
              className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-bg)] px-3 text-xs text-[var(--text-primary)]"
            />
            <div className="grid grid-cols-3 gap-2">
              <input
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="Category"
                className="h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-bg)] px-2.5 text-xs text-[var(--text-primary)]"
              />
              <select
                value={severity}
                onChange={(e) => setSeverity(e.target.value as CaseSeverity)}
                className="h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-bg)] px-2.5 text-xs text-[var(--text-primary)]"
              >
                <option value="Critical">Critical</option>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
              <input
                type="number"
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
                placeholder="Weight"
                className="h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-bg)] px-2.5 text-xs text-[var(--text-primary)]"
              />
            </div>
            <textarea
              rows={2}
              required
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              placeholder="Rule description *"
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-bg)] p-2.5 text-xs text-[var(--text-primary)]"
            />
            <input
              type="text"
              value={keywords}
              onChange={(e) => setKeywords(e.target.value)}
              placeholder="Comma-separated trigger keywords"
              className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-bg)] px-3 text-xs text-[var(--text-primary)]"
            />
            <Button type="submit" variant="primary" size="md" className="w-full">
              Create Rule
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}
