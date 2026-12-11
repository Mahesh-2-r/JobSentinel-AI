import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  BarChart3,
  Cpu,
  HardDrive,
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
import { USE_MOCK } from '@/services/api';
import {
  fetchAdminModelTelemetryViaApi,
  reloadAdminModelViaApi,
  type AdminModelTelemetryDTO,
} from '@/services/platform.service';

export function AdminModelsPage() {
  const [telemetry, setTelemetry] = useState<AdminModelTelemetryDTO | null>(null);
  const [loading, setLoading] = useState(!USE_MOCK);
  const [reloading, setReloading] = useState(false);

  const loadTelemetry = useCallback(async () => {
    if (USE_MOCK) return;
    setLoading(true);
    try {
      const data = await fetchAdminModelTelemetryViaApi();
      setTelemetry(data);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to load model telemetry.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTelemetry();
  }, [loadTelemetry]);

  const handleReload = async () => {
    if (USE_MOCK) {
      toast('Demo mode active — connect FastAPI to reload server ML artifacts.');
      return;
    }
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
      title="Model Monitoring"
      subtitle="Live FastAPI prediction runtime status, score distributions, and indicator attribution breakdown"
    >
      <div className="space-y-6">
        {/* Top Metrics */}
        <div className="grid grid-cols-1 gap-4 sm:gap-6 sm:grid-cols-2 xl:grid-cols-4">
          <Card className="p-6 flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[var(--text-secondary)]">Active Engine</span>
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--emerald-soft)] text-[var(--emerald)] dark:text-[#66D1B6]">
                <Cpu className="w-4 h-4" />
              </div>
            </div>
            <div>
              <p className="font-mono text-sm font-bold text-[var(--text-primary)] truncate">
                {telemetry?.model_name || 'heuristic-demo-fallback'}
              </p>
              <Badge variant={telemetry?.is_demo_fallback === false ? 'low' : 'neutral'} className="mt-2">
                {telemetry?.model_status || 'demo_fallback'}
              </Badge>
            </div>
          </Card>

          <Card className="p-6 flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[var(--text-secondary)]">
                Total Scored Jobs
              </span>
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--navy)]/10 text-[var(--text-primary)] dark:bg-white/10">
                <Activity className="w-4 h-4" />
              </div>
            </div>
            <p className="font-display text-[32px] font-bold leading-none text-[var(--text-primary)] tabular-nums">
              {telemetry?.total_analyses ?? 0}
            </p>
          </Card>

          <Card className="p-6 flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[var(--text-secondary)]">
                Average Risk Score
              </span>
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--status-medium-bg)] text-[#D97706] dark:text-[#FBBF24]">
                <BarChart3 className="w-4 h-4" />
              </div>
            </div>
            <p className="font-display text-[32px] font-bold leading-none text-[var(--text-primary)] tabular-nums">
              {telemetry?.average_risk_score !== null && telemetry?.average_risk_score !== undefined
                ? `${telemetry.average_risk_score}`
                : '—'}
            </p>
          </Card>

          <Card className="p-6 flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[var(--text-secondary)]">Storage Backend</span>
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--emerald-soft)] text-[var(--emerald)] dark:text-[#66D1B6]">
                <HardDrive className="w-4 h-4" />
              </div>
            </div>
            <div>
              <p className="font-mono text-sm font-bold text-[var(--text-primary)] uppercase">
                {telemetry?.storage_mode || 'in_memory'}
              </p>
              <p className="text-xs text-[var(--text-muted)] mt-1 tabular-nums">
                Cutoff: {telemetry?.fraud_prediction_threshold ?? 45}/100
              </p>
            </div>
          </Card>
        </div>

        {/* Action Strip */}
        <Card className="p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <h2 className="text-base font-bold text-[var(--text-primary)]">
              ML Pipeline &amp; Fallback Runtime
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              {telemetry?.is_demo_fallback
                ? 'Heuristic rule engine active (configure ML_MODEL_PATH in backend .env to load exported .joblib AutoScientist weights).'
                : 'Trained Scikit-learn / AutoScientist artifact loaded cleanly.'}
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <Button type="button" variant="outline" size="md" onClick={loadTelemetry} disabled={loading}>
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
            <Button type="button" variant="primary" size="md" onClick={handleReload} disabled={reloading}>
              <ShieldCheck className="w-4 h-4" />
              {reloading ? 'Reloading...' : 'Reload Artifact'}
            </Button>
          </div>
        </Card>

        {/* Charts Row */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-7 p-6 space-y-4">
            <div>
              <h3 className="text-base font-bold text-[var(--text-primary)]">
                Fraud Risk Score Distribution
              </h3>
              <p className="text-xs text-[var(--text-muted)]">
                Observed 0–100 score buckets across all persisted evaluations
              </p>
            </div>

            <div className="h-[260px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={telemetry?.score_buckets || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(154,163,168,0.22)" />
                  <XAxis dataKey="range" tick={{ fill: '#9AA3A8', fontSize: 12 }} />
                  <YAxis allowDecimals={false} tick={{ fill: '#9AA3A8', fontSize: 12 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--surface-card)',
                      borderColor: 'var(--border-subtle)',
                      borderRadius: '10px',
                      color: 'var(--text-primary)',
                    }}
                  />
                  <Bar dataKey="count" name="Analyses" fill="#1F7A63" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card className="lg:col-span-5 p-6 space-y-4">
            <div>
              <h3 className="text-base font-bold text-[var(--text-primary)]">
                Top Triggered Fraud Categories
              </h3>
              <p className="text-xs text-[var(--text-muted)]">
                Most frequent indicator categories surfaced by the analyzer
              </p>
            </div>

            {(telemetry?.top_indicator_categories || []).length === 0 ? (
              <p className="py-12 text-center text-xs text-[var(--text-muted)]">
                Run job analyses to inspect real indicator category counts.
              </p>
            ) : (
              <div className="space-y-3">
                {telemetry?.top_indicator_categories.map((cat) => (
                  <div
                    key={cat.category}
                    className="flex items-center justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-bg)] px-3.5 py-2.5 text-xs"
                  >
                    <span className="font-mono font-medium text-[var(--text-primary)]">
                      {cat.category}
                    </span>
                    <Badge variant="primary" className="tabular-nums">
                      {cat.count}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        {/* Canonical Features List */}
        <Card className="p-6 space-y-3">
          <h3 className="text-base font-bold text-[var(--text-primary)]">
            Pipeline Input Features ({(telemetry?.canonical_features || []).length})
          </h3>
          <div className="flex flex-wrap gap-2">
            {(telemetry?.canonical_features || []).map((feat) => (
              <span
                key={feat}
                className="rounded-md border border-[var(--border-subtle)] bg-[var(--surface-bg)] px-2.5 py-1 font-mono text-[11px] text-[var(--text-secondary)]"
              >
                {feat}
              </span>
            ))}
          </div>
        </Card>
      </div>
    </DashboardLayout>
  );
}
