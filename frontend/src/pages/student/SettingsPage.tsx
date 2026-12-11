import { useEffect, useState } from 'react';
import { Bell, Download, Moon, Save, Shield, Sun, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { useTheme } from '@/context/ThemeContext';
import { useAuth } from '@/context/AuthContext';
import { useAnalysisContext } from '@/context/AnalysisContext';
import { USE_MOCK } from '@/services/api';
import {
  fetchWorkspaceSettingsViaApi,
  updateWorkspaceSettingsViaApi,
  type WorkspaceSettingsDTO,
} from '@/services/platform.service';

const LOCAL_SETTINGS_KEY = 'jobsentinel_workspace_settings_v1';

export function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const { session } = useAuth();
  const { scans, clearPrivateData } = useAnalysisContext();
  const userId = session.userId || 'usr-job-seeker-01';

  const [prefs, setPrefs] = useState<WorkspaceSettingsDTO>(() => {
    try {
      const raw = localStorage.getItem(LOCAL_SETTINGS_KEY);
      if (raw) return JSON.parse(raw) as WorkspaceSettingsDTO;
    } catch {
      // Ignore storage errors
    }
    return {
      user_id: userId,
      email_alerts: true,
      high_risk_auto_save: true,
      default_min_risk_filter: 'all',
      compact_tables: false,
    };
  });
  const [saving, setSaving] = useState(false);
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);

  useEffect(() => {
    if (USE_MOCK) return;
    let active = true;
    fetchWorkspaceSettingsViaApi(userId)
      .then((res) => {
        if (!active) return;
        setPrefs(res);
        localStorage.setItem(LOCAL_SETTINGS_KEY, JSON.stringify(res));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [userId]);

  const handleSavePrefs = async () => {
    setSaving(true);
    try {
      localStorage.setItem(LOCAL_SETTINGS_KEY, JSON.stringify(prefs));
      if (!USE_MOCK) {
        const updated = await updateWorkspaceSettingsViaApi({ ...prefs, user_id: userId });
        setPrefs(updated);
      }
      toast.success('Workspace preferences saved.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to save settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleExportHistory = () => {
    const blob = new Blob([JSON.stringify(scans, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `jobsentinel-scans-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${scans.length} scan record(s).`);
  };

  const handleClearData = () => {
    clearPrivateData();
    setClearConfirmOpen(false);
    toast.success('Cleared local browser workspace cache.');
  };

  return (
    <DashboardLayout
      title="Settings"
      subtitle="Configure theme appearance, fraud alert preferences, and workspace data"
    >
      <div className="max-w-4xl space-y-6">
        {/* Theme Appearance */}
        <Card className="p-6 space-y-4">
          <div className="border-b border-[var(--border-subtle)] pb-3.5">
            <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
              Interface Appearance
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Switch smoothly between Soft White light mode and Deep Navy dark mode.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setTheme('light')}
              className={`flex items-center gap-3 rounded-xl border p-4 text-left transition-colors cursor-pointer ${
                theme === 'light'
                  ? 'border-[var(--emerald)] bg-[var(--emerald-soft)]'
                  : 'border-[var(--border-subtle)] bg-[var(--surface-bg)] hover:border-[var(--border-strong)]'
              }`}
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-white text-[#081C2D] border border-[var(--border-subtle)]">
                <Sun className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-[var(--text-primary)]">Light Mode</p>
                <p className="text-xs text-[var(--text-muted)]">Soft White surface with Navy ink</p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setTheme('dark')}
              className={`flex items-center gap-3 rounded-xl border p-4 text-left transition-colors cursor-pointer ${
                theme === 'dark'
                  ? 'border-[var(--emerald)] bg-[var(--emerald-soft)]'
                  : 'border-[var(--border-subtle)] bg-[var(--surface-bg)] hover:border-[var(--border-strong)]'
              }`}
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#081C2D] text-[#66D1B6] border border-white/15">
                <Moon className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-[var(--text-primary)]">Dark Mode</p>
                <p className="text-xs text-[var(--text-muted)]">Deep Navy contrast theme</p>
              </div>
            </button>
          </div>
        </Card>

        {/* Scanning & Alert Preferences */}
        <Card className="p-6 space-y-5">
          <div className="flex items-center gap-3 border-b border-[var(--border-subtle)] pb-3.5">
            <Bell className="w-5 h-5 text-[var(--emerald)] dark:text-[#66D1B6]" />
            <div>
              <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
                Scanner &amp; Notification Preferences
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Control default risk filtering and automated high-risk flags.
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <label className="flex items-center justify-between gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-bg)] p-4 cursor-pointer">
              <div>
                <p className="text-sm font-semibold text-[var(--text-primary)]">
                  High-Risk Alert Prompts
                </p>
                <p className="text-xs text-[var(--text-muted)]">
                  Highlight safety warnings immediately when a posting scores High Risk.
                </p>
              </div>
              <input
                type="checkbox"
                checked={prefs.email_alerts}
                onChange={(e) => setPrefs((p) => ({ ...p, email_alerts: e.target.checked }))}
                className="h-5 w-5 accent-[var(--emerald)] cursor-pointer"
              />
            </label>

            <label className="flex items-center justify-between gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-bg)] p-4 cursor-pointer">
              <div>
                <p className="text-sm font-semibold text-[var(--text-primary)]">
                  Auto-Bookmark Flagged Opportunities
                </p>
                <p className="text-xs text-[var(--text-muted)]">
                  Keep High Risk scans easy to reference inside Saved Jobs &amp; Reporting.
                </p>
              </div>
              <input
                type="checkbox"
                checked={prefs.high_risk_auto_save}
                onChange={(e) =>
                  setPrefs((p) => ({ ...p, high_risk_auto_save: e.target.checked }))
                }
                className="h-5 w-5 accent-[var(--emerald)] cursor-pointer"
              />
            </label>

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-bg)] p-4">
              <div>
                <p className="text-sm font-semibold text-[var(--text-primary)]">
                  Default History Filter
                </p>
                <p className="text-xs text-[var(--text-muted)]">
                  Initial risk tier selected when inspecting scan logs.
                </p>
              </div>
              <select
                value={prefs.default_min_risk_filter}
                onChange={(e) =>
                  setPrefs((p) => ({
                    ...p,
                    default_min_risk_filter: e.target.value as WorkspaceSettingsDTO['default_min_risk_filter'],
                  }))
                }
                className="min-h-11 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-card)] px-3 text-xs font-semibold text-[var(--text-primary)]"
              >
                <option value="all">All Risk Tiers</option>
                <option value="Low">Low Risk Only</option>
                <option value="Medium">Medium Risk Only</option>
                <option value="High">High Risk Only</option>
              </select>
            </div>
          </div>

          <Button type="button" variant="primary" onClick={handleSavePrefs} disabled={saving}>
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save Preferences'}
          </Button>
        </Card>

        {/* Data Export & Local Cache Controls */}
        <Card className="p-6 space-y-4">
          <div className="flex items-center gap-3 border-b border-[var(--border-subtle)] pb-3.5">
            <Shield className="w-5 h-5 text-[var(--text-primary)]" />
            <div>
              <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
                Data &amp; Privacy Controls
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Download your local scan history JSON or reset cached workspace data.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button type="button" variant="secondary" onClick={handleExportHistory}>
              <Download className="w-4 h-4" />
              Export Scan History ({scans.length})
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => setClearConfirmOpen(true)}
              className="text-[#DC2626] border-[var(--status-high-border)] hover:bg-[var(--status-high-bg)]"
            >
              <Trash2 className="w-4 h-4" />
              Clear Local Cache
            </Button>
          </div>
        </Card>
      </div>

      <ConfirmDialog
        open={clearConfirmOpen}
        onOpenChange={setClearConfirmOpen}
        title="Clear local workspace cache?"
        description="This removes cached scan history, bookmarks, and local report drafts from this browser."
        confirmLabel="Clear Cache"
        onConfirm={handleClearData}
      />
    </DashboardLayout>
  );
}
