import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Moon, RefreshCw, Save, Server, Shield, Sun } from 'lucide-react';
import { toast } from 'sonner';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useTheme } from '@/context/ThemeContext';
import { apiClient, USE_MOCK } from '@/services/api';
import {
  fetchAdminSettingsViaApi,
  updateAdminSettingsViaApi,
  type AdminSettingsDTO,
} from '@/services/platform.service';

interface HealthStatusDTO {
  status: string;
  version: string;
  environment: string;
  ml_model: { model_name: string; model_status: string };
  database: { storage_mode: string };
}

export function AdminSettingsPage() {
  const { theme, setTheme } = useTheme();
  const [settings, setSettings] = useState<AdminSettingsDTO>({
    high_risk_threshold: 65,
    medium_risk_threshold: 30,
    fraud_prediction_threshold: 45,
    allow_public_registration: true,
    ml_enable_shap: true,
  });
  const [health, setHealth] = useState<HealthStatusDTO | null>(null);
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    if (USE_MOCK) return;
    try {
      const rootOrigin = apiClient.defaults.baseURL?.replace(/\/api\/v1$/, '') || 'http://127.0.0.1:8000';
      const [cfg, healthRes] = await Promise.all([
        fetchAdminSettingsViaApi(),
        fetch(`${rootOrigin}/health`).then((r) => (r.ok ? r.json() : null)).catch(() => null),
      ]);
      setSettings(cfg);
      if (healthRes) setHealth(healthRes);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to fetch admin settings.');
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (settings.medium_risk_threshold >= settings.high_risk_threshold) {
      toast.error('Medium risk threshold must be lower than High risk threshold.');
      return;
    }
    setSaving(true);
    try {
      const updated = await updateAdminSettingsViaApi(settings);
      setSettings(updated);
      toast.success('Platform thresholds and security policies updated.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to save platform settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout
      role="admin"
      title="Admin Settings"
      subtitle="Configure risk scoring thresholds, public registration access, and console diagnostics"
    >
      <div className="max-w-4xl space-y-6">
        {/* Live Backend Diagnostics */}
        <Card className="p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3.5">
            <div className="flex items-center gap-2.5">
              <Server className="w-5 h-5 text-[var(--emerald)] dark:text-[#66D1B6]" />
              <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
                Backend Runtime Diagnostics
              </h2>
            </div>
            <Button type="button" variant="outline" size="sm" onClick={loadData}>
              <RefreshCw className="w-3.5 h-3.5" />
              Probe Health
            </Button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4 text-xs">
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-bg)] p-3.5 space-y-1">
              <p className="text-[var(--text-muted)]">API Status</p>
              <Badge variant={health?.status === 'healthy' ? 'low' : 'neutral'}>
                {health?.status || (USE_MOCK ? 'Mock Mode' : 'Checking...')}
              </Badge>
            </div>
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-bg)] p-3.5 space-y-1">
              <p className="text-[var(--text-muted)]">Storage Mode</p>
              <p className="font-mono font-bold text-[var(--text-primary)]">
                {health?.database?.storage_mode || 'in_memory'}
              </p>
            </div>
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-bg)] p-3.5 space-y-1">
              <p className="text-[var(--text-muted)]">Engine</p>
              <p className="font-mono font-bold text-[var(--text-primary)] truncate">
                {health?.ml_model?.model_status || 'demo_fallback'}
              </p>
            </div>
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-bg)] p-3.5 space-y-1">
              <p className="text-[var(--text-muted)]">Version</p>
              <p className="font-mono font-bold text-[var(--text-primary)]">
                v{health?.version || '1.0.0'}
              </p>
            </div>
          </div>
        </Card>

        {/* Thresholds & Policy Controls */}
        <Card className="p-6 space-y-5">
          <div className="flex items-center gap-2.5 border-b border-[var(--border-subtle)] pb-3.5">
            <Shield className="w-5 h-5 text-[var(--emerald)] dark:text-[#66D1B6]" />
            <div>
              <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
                Risk Thresholds &amp; Registration Policies
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Applied immediately to new /api/v1/analyze evaluations and /api/v1/auth/register requests.
              </p>
            </div>
          </div>

          <form onSubmit={handleSave} className="space-y-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <label htmlFor="cfg-med" className="block text-xs font-semibold text-[var(--text-primary)]">
                  Medium Risk Cutoff (10–64)
                </label>
                <input
                  id="cfg-med"
                  type="number"
                  min={10}
                  max={64}
                  value={settings.medium_risk_threshold}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, medium_risk_threshold: Number(e.target.value) }))
                  }
                  className="min-h-11 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--surface-card)] px-3.5 font-mono text-sm text-[var(--text-primary)] tabular-nums"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="cfg-pred" className="block text-xs font-semibold text-[var(--text-primary)]">
                  Fraud Label Cutoff (10–90)
                </label>
                <input
                  id="cfg-pred"
                  type="number"
                  min={10}
                  max={90}
                  value={settings.fraud_prediction_threshold}
                  onChange={(e) =>
                    setSettings((s) => ({
                      ...s,
                      fraud_prediction_threshold: Number(e.target.value),
                    }))
                  }
                  className="min-h-11 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--surface-card)] px-3.5 font-mono text-sm text-[var(--text-primary)] tabular-nums"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="cfg-high" className="block text-xs font-semibold text-[var(--text-primary)]">
                  High Risk Cutoff (40–95)
                </label>
                <input
                  id="cfg-high"
                  type="number"
                  min={40}
                  max={95}
                  value={settings.high_risk_threshold}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, high_risk_threshold: Number(e.target.value) }))
                  }
                  className="min-h-11 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--surface-card)] px-3.5 font-mono text-sm text-[var(--text-primary)] tabular-nums"
                />
              </div>
            </div>

            <div className="space-y-3">
              <label className="flex items-center justify-between gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-bg)] p-4 cursor-pointer">
                <div>
                  <p className="text-sm font-semibold text-[var(--text-primary)]">
                    Allow Public Job Seeker Registration
                  </p>
                  <p className="text-xs text-[var(--text-muted)]">
                    When disabled, POST /api/v1/auth/register rejects self-signup attempts.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={settings.allow_public_registration}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, allow_public_registration: e.target.checked }))
                  }
                  className="h-5 w-5 accent-[var(--emerald)] cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-bg)] p-4 cursor-pointer">
                <div>
                  <p className="text-sm font-semibold text-[var(--text-primary)]">
                    Enable SHAP Feature Attribution
                  </p>
                  <p className="text-xs text-[var(--text-muted)]">
                    Compute model feature explainability when compatible Scikit-learn trees are loaded.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={settings.ml_enable_shap}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, ml_enable_shap: e.target.checked }))
                  }
                  className="h-5 w-5 accent-[var(--emerald)] cursor-pointer"
                />
              </label>
            </div>

            <Button type="submit" variant="primary" disabled={saving}>
              <Save className="w-4 h-4" />
              {saving ? 'Saving...' : 'Save Platform Settings'}
            </Button>
          </form>
        </Card>

        {/* Admin Console Theme */}
        <Card className="p-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-bold text-[var(--text-primary)]">Console Appearance</h3>
            <p className="text-xs text-[var(--text-muted)]">
              Toggle between Soft White light mode and Deep Navy dark mode.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant={theme === 'light' ? 'primary' : 'outline'}
              size="sm"
              onClick={() => setTheme('light')}
            >
              <Sun className="w-4 h-4" />
              Light
            </Button>
            <Button
              type="button"
              variant={theme === 'dark' ? 'primary' : 'outline'}
              size="sm"
              onClick={() => setTheme('dark')}
            >
              <Moon className="w-4 h-4" />
              Dark
            </Button>
          </div>
        </Card>
      </div>
    </DashboardLayout>
  );
}
