import { useCallback, useEffect, useState } from 'react';
import { Activity, Cpu, Database, Globe, HeartPulse, Server } from 'lucide-react';
import { toast } from 'sonner';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  CommandSectionHeader,
  IntelStatCard,
} from '@/components/admin/AdminCommandPrimitives';
import { fetchSystemHealthTelemetryApi } from '@/services/adminIntel.service';

interface HealthPayload {
  api: {
    status: string;
    version: string;
    environment: string;
    total_requests: number;
    failed_requests: number;
    error_rate_pct: number;
    avg_response_ms: number;
    p95_response_ms: number;
    recent_errors: Array<{
      timestamp: string;
      method: string;
      path: string;
      status_code: number;
      latency_ms: number;
    }>;
  };
  database: {
    configured: boolean;
    connected: boolean;
    mode: string;
  };
  ml_runtime: {
    model_name: string;
    model_status: string;
    is_demo_fallback: boolean;
  };
  external_services: {
    url_fetch_enabled: boolean;
    external_verification_enabled: boolean;
    adzuna_configured: boolean;
    opencorporates_configured: boolean;
    clearbit_configured: boolean;
  };
}

export function AdminSystemHealthPage() {
  const [health, setHealth] = useState<HealthPayload | null>(null);
  const [loading, setLoading] = useState(true);

  const loadHealth = useCallback(async () => {
    setLoading(true);
    try {
      const res = (await fetchSystemHealthTelemetryApi()) as HealthPayload;
      setHealth(res);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to probe System Health.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadHealth();
  }, [loadHealth]);

  return (
    <DashboardLayout
      role="admin"
      title="System Health"
      subtitle="Live FastAPI runtime latency, error rates, database connection state, and external provider status"
    >
      <div className="space-y-6">
        <CommandSectionHeader
          eyebrow="OPERATIONS TELEMETRY"
          title="Platform Infrastructure & Latency Monitor"
          description="Displays genuine request latency, database connection mode, and safe boolean provider readiness flags (never exposes API keys or secrets)."
          onRefresh={() => void loadHealth()}
          loading={loading}
        />

        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <IntelStatCard
            label="Backend Status"
            value={health?.api.status.toUpperCase() || 'CHECKING'}
            hint={`v${health?.api.version || '1.0.0'} · ${health?.api.environment || 'dev'}`}
            icon={Server}
            tone="emerald"
          />
          <IntelStatCard
            label="Avg / P95 Latency"
            value={health ? `${health.api.avg_response_ms} ms` : '—'}
            hint={health ? `P95: ${health.api.p95_response_ms} ms` : ''}
            icon={Activity}
          />
          <IntelStatCard
            label="Error Rate"
            value={health ? `${health.api.error_rate_pct}%` : '—'}
            hint={health ? `${health.api.failed_requests}/${health.api.total_requests} reqs` : ''}
            icon={HeartPulse}
            tone={health && health.api.error_rate_pct > 10 ? 'crimson' : 'emerald'}
          />
          <IntelStatCard
            label="Storage Mode"
            value={health?.database.mode || 'in_memory'}
            hint={health?.database.connected ? 'MongoDB connected' : 'In-memory store'}
            icon={Database}
          />
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <Card className="p-5 space-y-3 text-xs">
            <div className="flex items-center gap-2 border-b border-[var(--border-subtle)] pb-2.5">
              <Cpu className="h-4 w-4 text-[#FB7185]" />
              <h3 className="text-sm font-bold text-[var(--text-primary)]">
                ML &amp; External Service Readiness
              </h3>
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span>Active Analyzer Engine</span>
                <Badge variant={health?.ml_runtime.is_demo_fallback ? 'medium' : 'low'}>
                  {health?.ml_runtime.model_name || 'heuristic-demo-fallback'}
                </Badge>
              </div>
              <div className="flex items-center justify-between">
                <span>Public URL Fetching</span>
                <Badge variant={health?.external_services.url_fetch_enabled ? 'low' : 'neutral'}>
                  {health?.external_services.url_fetch_enabled ? 'Enabled' : 'Disabled'}
                </Badge>
              </div>
              <div className="flex items-center justify-between">
                <span>External DNS / HTTP Verification</span>
                <Badge variant={health?.external_services.external_verification_enabled ? 'low' : 'neutral'}>
                  {health?.external_services.external_verification_enabled ? 'Enabled' : 'Offline Safe Mode'}
                </Badge>
              </div>
              <div className="flex items-center justify-between">
                <span>Optional Provider Credentials (Adzuna / OpenCorporates)</span>
                <Badge variant="neutral">
                  {health?.external_services.adzuna_configured || health?.external_services.opencorporates_configured
                    ? 'Configured'
                    : 'Not Configured'}
                </Badge>
              </div>
            </div>
          </Card>

          <Card className="p-5 space-y-3 text-xs">
            <div className="flex items-center gap-2 border-b border-[var(--border-subtle)] pb-2.5">
              <Globe className="h-4 w-4 text-[#FB7185]" />
              <h3 className="text-sm font-bold text-[var(--text-primary)]">
                Recent HTTP 4xx / 5xx Diagnostics ({health?.api.recent_errors.length ?? 0})
              </h3>
            </div>
            {!health?.api.recent_errors.length ? (
              <p className="py-6 text-center text-[var(--text-muted)]">
                Zero HTTP errors recorded in the current runtime session.
              </p>
            ) : (
              <div className="space-y-2 max-h-[200px] overflow-y-auto">
                {health.api.recent_errors.map((er, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between rounded-md border border-[var(--border-subtle)] bg-[var(--surface-bg)] px-3 py-2"
                  >
                    <span className="font-mono text-[var(--text-primary)]">
                      {er.method} {er.path}
                    </span>
                    <Badge variant="high" className="font-mono">
                      HTTP {er.status_code} ({er.latency_ms}ms)
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}
