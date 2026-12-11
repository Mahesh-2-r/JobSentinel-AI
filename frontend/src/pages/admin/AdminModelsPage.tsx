import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  Activity,
  BarChart3,
  Cpu,
  FlaskConical,
  Play,
  Plus,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { toast } from 'sonner';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CommandSectionHeader, IntelStatCard } from '@/components/admin/AdminCommandPrimitives';
import {
  addEvalSampleApi,
  fetchEvalSamplesApi,
  runEvaluationSuiteApi,
  type EvalSampleDTO,
} from '@/services/adminIntel.service';
import {
  fetchAdminModelTelemetryViaApi,
  reloadAdminModelViaApi,
  type AdminModelTelemetryDTO,
} from '@/services/platform.service';

export function AdminModelsPage() {
  const [telemetry, setTelemetry] = useState<AdminModelTelemetryDTO | null>(null);
  const [samples, setSamples] = useState<EvalSampleDTO[]>([]);
  const [evalMetrics, setEvalMetrics] = useState<{
    precision: number;
    recall: number;
    f1_score: number;
    true_positives: number;
    false_positives: number;
    true_negatives: number;
    false_negatives: number;
  } | null>(null);
  const [workspaceNote, setWorkspaceNote] = useState('');
  const [runningEval, setRunningEval] = useState(false);
  const [reloading, setReloading] = useState(false);

  const [jobTitle, setJobTitle] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [jobDesc, setJobDesc] = useState('');
  const [expectedLabel, setExpectedLabel] = useState<'genuine' | 'fraudulent'>('fraudulent');

  const loadAll = useCallback(async () => {
    try {
      const [tel, samp] = await Promise.all([
        fetchAdminModelTelemetryViaApi(),
        fetchEvalSamplesApi(),
      ]);
      setTelemetry(tel);
      setSamples(samp);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to load AI Evaluation Studio.');
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleRunEval = async () => {
    setRunningEval(true);
    try {
      const res = await runEvaluationSuiteApi();
      setEvalMetrics(res.metrics);
      setSamples(res.samples);
      setWorkspaceNote(res.workspace_note);
      toast.success(`Evaluation suite finished (${res.sample_count} samples scored).`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Evaluation run failed.');
    } finally {
      setRunningEval(false);
    }
  };

  const handleAddSample = async (e: FormEvent) => {
    e.preventDefault();
    if (jobTitle.trim().length < 2 || jobDesc.trim().length < 15) {
      toast.error('Enter job title and at least 15 chars description.');
      return;
    }
    try {
      const created = await addEvalSampleApi({
        job_title: jobTitle.trim(),
        company_name: companyName.trim() || 'Benchmark Firm',
        job_description: jobDesc.trim(),
        expected_label: expectedLabel,
      });
      setSamples((prev) => [created, ...prev]);
      setJobTitle('');
      setCompanyName('');
      setJobDesc('');
      toast.success('Added sample to evaluation suite.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not add evaluation sample.');
    }
  };

  const handleReload = async () => {
    setReloading(true);
    try {
      const data = await reloadAdminModelViaApi();
      setTelemetry(data);
      toast.success(`Model status refreshed: ${data.model_name} (${data.model_status}).`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Model reload failed.');
    } finally {
      setReloading(false);
    }
  };

  return (
    <DashboardLayout
      role="admin"
      title="AI Evaluation Studio"
      subtitle="Model runtime monitoring, labelled benchmark evaluation (Precision/Recall/F1), and error auditing"
    >
      <div className="space-y-6">
        <CommandSectionHeader
          eyebrow="MODEL QUALITY & EVALUATION"
          title="AI Evaluation Studio & Runtime Diagnostics"
          description="Test active engine precision, recall, and F1 over admin-curated labelled job postings without inventing metrics."
          onRefresh={() => void loadAll()}
          actions={
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="outline" size="sm" disabled={reloading} onClick={() => void handleReload()}>
                <RefreshCw className={`h-3.5 w-3.5 ${reloading ? 'animate-spin' : ''}`} />
                <span>Reload Model</span>
              </Button>
              <Button type="button" variant="primary" size="sm" disabled={runningEval} onClick={() => void handleRunEval()}>
                <Play className="h-3.5 w-3.5" />
                <span>{runningEval ? 'Running Suite...' : 'Run Evaluation Test'}</span>
              </Button>
            </div>
          }
        />

        <div className="rounded-lg border border-[#F59E0B]/35 bg-[#F59E0B]/10 px-4 py-3 text-xs text-[#FCD34D]">
          {workspaceNote ||
            (telemetry?.is_demo_fallback
              ? 'Demo Evaluation Workspace active: metrics reflect deterministic rule evaluation across curated samples until a trained ML artifact is loaded.'
              : `Active ML artifact "${telemetry?.model_name}" evaluated over labelled test cases.`)}
        </div>

        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <IntelStatCard
            label="Active Engine"
            value={telemetry?.model_status || 'standby'}
            hint={telemetry?.model_name || 'heuristic-demo-fallback'}
            icon={Cpu}
          />
          <IntelStatCard
            label="Precision"
            value={evalMetrics ? `${Math.round(evalMetrics.precision * 100)}%` : 'Run Test'}
            hint={evalMetrics ? `TP: ${evalMetrics.true_positives} · FP: ${evalMetrics.false_positives}` : 'Click Run Evaluation Test'}
            icon={ShieldCheck}
            tone="emerald"
          />
          <IntelStatCard
            label="Recall"
            value={evalMetrics ? `${Math.round(evalMetrics.recall * 100)}%` : 'Run Test'}
            hint={evalMetrics ? `FN: ${evalMetrics.false_negatives}` : 'Curated ground truth'}
            icon={Activity}
          />
          <IntelStatCard
            label="F1 Score"
            value={evalMetrics ? evalMetrics.f1_score : 'Run Test'}
            hint={`${samples.length} labelled examples`}
            icon={BarChart3}
            tone="crimson"
          />
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Score Distribution Chart */}
          <Card className="lg:col-span-6 p-5 space-y-3">
            <h3 className="text-sm font-bold text-[var(--text-primary)]">
              Live Score Distribution (Persisted Scans)
            </h3>
            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={telemetry?.score_buckets || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
                  <XAxis dataKey="range" stroke="var(--text-muted)" fontSize={11} />
                  <YAxis allowDecimals={false} stroke="var(--text-muted)" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--surface-card)',
                      borderColor: 'var(--border-strong)',
                      borderRadius: 8,
                      color: 'var(--text-primary)',
                      fontSize: 12,
                    }}
                  />
                  <Bar dataKey="count" name="Analyses" fill="var(--emerald)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          {/* Add Evaluation Example Form */}
          <Card className="lg:col-span-6 p-5 space-y-3">
            <div className="flex items-center gap-2">
              <FlaskConical className="h-4 w-4 text-[#FB7185]" />
              <h3 className="text-sm font-bold text-[var(--text-primary)]">
                Add Labelled Evaluation Example
              </h3>
            </div>
            <form onSubmit={handleAddSample} className="space-y-2.5">
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <input
                  type="text"
                  required
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                  placeholder="Job title *"
                  className="h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-bg)] px-3 text-xs text-[var(--text-primary)]"
                />
                <input
                  type="text"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="Company name"
                  className="h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-bg)] px-3 text-xs text-[var(--text-primary)]"
                />
              </div>
              <textarea
                rows={3}
                required
                value={jobDesc}
                onChange={(e) => setJobDesc(e.target.value)}
                placeholder="Paste labelled job text for regression testing..."
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-bg)] p-2.5 text-xs text-[var(--text-primary)]"
              />
              <div className="flex items-center gap-2">
                <select
                  value={expectedLabel}
                  onChange={(e) => setExpectedLabel(e.target.value as 'genuine' | 'fraudulent')}
                  className="h-9 flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-bg)] px-3 text-xs text-[var(--text-primary)]"
                >
                  <option value="fraudulent">Expected Label: Fraudulent</option>
                  <option value="genuine">Expected Label: Genuine</option>
                </select>
                <Button type="submit" variant="primary" size="sm">
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add Sample</span>
                </Button>
              </div>
            </form>
          </Card>
        </div>

        {/* Evaluation Dataset Table */}
        <Card className="p-4 overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] font-mono text-[10px] uppercase text-[var(--text-muted)]">
                <th className="py-2 pr-3">Sample</th>
                <th className="py-2 pr-3">Expected Label</th>
                <th className="py-2 pr-3">Last Prediction</th>
                <th className="py-2 pr-3">Outcome</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {samples.map((s) => (
                <tr key={s.sample_id}>
                  <td className="py-2.5 pr-3">
                    <p className="font-bold text-[var(--text-primary)]">{s.job_title}</p>
                    <p className="text-[11px] text-[var(--text-muted)]">{s.company_name} · {s.sample_id}</p>
                  </td>
                  <td className="py-2.5 pr-3">
                    <Badge variant={s.expected_label === 'fraudulent' ? 'high' : 'low'}>
                      {s.expected_label}
                    </Badge>
                  </td>
                  <td className="py-2.5 pr-3 font-mono">
                    {s.last_predicted_label
                      ? `${s.last_predicted_label} (${s.last_risk_score}/100)`
                      : 'Not tested yet'}
                  </td>
                  <td className="py-2.5 pr-3">
                    {s.is_correct === null || s.is_correct === undefined ? (
                      <Badge variant="neutral">Pending</Badge>
                    ) : s.is_correct ? (
                      <Badge variant="low">Match</Badge>
                    ) : (
                      <Badge variant="high">Mismatch</Badge>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </div>
    </DashboardLayout>
  );
}
