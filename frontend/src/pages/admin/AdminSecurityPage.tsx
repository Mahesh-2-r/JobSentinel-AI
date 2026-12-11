import { useCallback, useEffect, useState } from 'react';
import { Lock, ShieldAlert, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  CommandSectionHeader,
  DataOriginBadge,
} from '@/components/admin/AdminCommandPrimitives';
import {
  fetchSecurityOverviewApi,
  updateSecurityPolicyApi,
  type RolePolicyDTO,
  type SecurityEventDTO,
} from '@/services/adminIntel.service';

export function AdminSecurityPage() {
  const [policies, setPolicies] = useState<RolePolicyDTO[]>([]);
  const [events, setEvents] = useState<SecurityEventDTO[]>([]);
  const [actorTier, setActorTier] = useState('');
  const [loading, setLoading] = useState(true);

  const loadSecurity = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchSecurityOverviewApi();
      setPolicies(res.policies);
      setEvents(res.events);
      setActorTier(res.active_actor?.role_tier || 'super_admin');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to fetch security matrix.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSecurity();
  }, [loadSecurity]);

  const handleTogglePermission = async (
    policy: RolePolicyDTO,
    permKey: string
  ) => {
    if (policy.role_tier === 'super_admin') {
      toast.info('Super Admin permissions cannot be disabled.');
      return;
    }
    const next = {
      ...policy.permissions,
      [permKey]: !policy.permissions[permKey],
    };
    try {
      const updated = await updateSecurityPolicyApi(policy.role_tier, next);
      setPolicies((prev) =>
        prev.map((p) => (p.role_tier === updated.role_tier ? updated : p))
      );
      toast.success(`Updated ${permKey} for ${updated.label}.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Permission update denied.');
    }
  };

  const permKeys =
    policies[0] ? Object.keys(policies[0].permissions) : [];

  return (
    <DashboardLayout
      role="admin"
      title="Security & Permissions"
      subtitle="Granular server-enforced RBAC matrix, login telemetry, and blocked access alerts"
    >
      <div className="space-y-6">
        <CommandSectionHeader
          eyebrow="ROLE-BASED ACCESS CONTROL"
          title="RBAC Permission Matrix & Security Events"
          description={`Active session tier: ${actorTier}. Super Admin permissions enforce backend API authorization across sensitive operations.`}
          onRefresh={() => void loadSecurity()}
          loading={loading}
        />

        {/* RBAC Matrix */}
        <Card className="p-5 overflow-x-auto space-y-3">
          <div className="flex items-center gap-2">
            <Lock className="h-4 w-4 text-[#FB7185]" />
            <h3 className="text-sm font-bold text-[var(--text-primary)]">
              Granular Domain Permissions
            </h3>
          </div>
          <table className="w-full min-w-[660px] text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] font-mono text-[10px] uppercase text-[var(--text-muted)]">
                <th className="py-2 pr-3">Capability</th>
                {policies.map((p) => (
                  <th key={p.role_tier} className="py-2 px-3 text-center">
                    {p.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {permKeys.map((pk) => (
                <tr key={pk}>
                  <td className="py-2.5 pr-3 font-mono font-semibold text-[var(--text-primary)]">
                    {pk.replace(/_/g, ' ')}
                  </td>
                  {policies.map((pol) => {
                    const enabled = Boolean(pol.permissions[pk]);
                    return (
                      <td key={pol.role_tier} className="py-2.5 px-3 text-center">
                        <button
                          type="button"
                          onClick={() => void handleTogglePermission(pol, pk)}
                          className={`rounded-md px-2.5 py-1 font-mono text-[10px] font-bold cursor-pointer ${
                            enabled
                              ? 'bg-[#10B981]/18 text-[#10B981] border border-[#10B981]/40'
                              : 'bg-[var(--surface-bg)] text-[var(--text-muted)] border border-[var(--border-subtle)]'
                          }`}
                        >
                          {enabled ? 'ALLOW' : 'DENY'}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </Card>

        {/* Security Events */}
        <Card className="p-5 space-y-3">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-[#FB7185]" />
            <h3 className="text-sm font-bold text-[var(--text-primary)]">
              Access Activity &amp; Blocked Privilege Escalation Attempts
            </h3>
          </div>
          <div className="space-y-2">
            {events.map((ev) => (
              <div
                key={ev.event_id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-bg)] p-3 text-xs"
              >
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    {ev.status === 'success' ? (
                      <ShieldCheck className="h-3.5 w-3.5 text-[#10B981]" />
                    ) : (
                      <ShieldAlert className="h-3.5 w-3.5 text-[#FB7185]" />
                    )}
                    <span className="font-bold text-[var(--text-primary)]">
                      {ev.event_type}
                    </span>
                    <DataOriginBadge origin={ev.data_origin} />
                  </div>
                  <p className="text-[11px] text-[var(--text-secondary)]">
                    Actor: <span className="font-mono">{ev.actor_email}</span> · {ev.details}
                  </p>
                </div>
                <div className="flex items-center gap-2 font-mono text-[10px] text-[var(--text-muted)]">
                  <Badge variant={ev.status === 'success' ? 'low' : 'high'}>
                    {ev.status}
                  </Badge>
                  <span>{new Date(ev.timestamp).toLocaleString()}</span>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </DashboardLayout>
  );
}
