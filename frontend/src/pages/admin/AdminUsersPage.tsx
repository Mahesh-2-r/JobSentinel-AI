import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  RefreshCw,
  Search,
  Shield,
  ShieldBan,
  Trash2,
  UserCheck,
  Users,
} from 'lucide-react';
import { toast } from 'sonner';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { USE_MOCK } from '@/services/api';
import { INITIAL_MOCK_USERS } from '@/mocks/users.mock';
import {
  deleteAdminUserViaApi,
  fetchAdminUsersViaApi,
  mapBackendUser,
  updateAdminUserViaApi,
} from '@/services/platform.service';
import type { RoleTier, UserProfile } from '@/types/user.types';

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function AdminUsersPage() {
  const [users, setUsers] = useState<UserProfile[]>(() =>
    INITIAL_MOCK_USERS.map((u) => u.profile)
  );
  const [loading, setLoading] = useState(!USE_MOCK);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | 'job_seeker' | 'admin'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'suspended'>('all');
  const [deleteTarget, setDeleteTarget] = useState<UserProfile | null>(null);

  const loadUsers = useCallback(async () => {
    if (USE_MOCK) return;
    setLoading(true);
    try {
      const data = await fetchAdminUsersViaApi();
      setUsers(data.users.map(mapBackendUser));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to load users from FastAPI.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== 'all' && u.role !== roleFilter) return false;
      if (statusFilter !== 'all' && u.status !== statusFilter) return false;
      if (!q) return true;
      return (
        u.fullName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.institution || '').toLowerCase().includes(q)
      );
    });
  }, [users, search, roleFilter, statusFilter]);

  const activeCount = users.filter((u) => u.status === 'active').length;
  const suspendedCount = users.filter((u) => u.status === 'suspended').length;
  const adminCount = users.filter((u) => u.role === 'admin').length;

  const handleRoleTierChange = async (user: UserProfile, nextTier: RoleTier) => {
    try {
      const updated = await updateAdminUserViaApi(user.id, { role_tier: nextTier });
      const mapped = mapBackendUser(updated);
      setUsers((prev) => prev.map((u) => (u.id === mapped.id ? mapped : u)));
      toast.success(`Updated ${user.fullName} role tier to ${nextTier}.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Role update blocked by server RBAC.');
    }
  };

  const handleToggleStatus = async (user: UserProfile) => {
    const nextStatus = user.status === 'active' ? 'suspended' : 'active';
    try {
      if (!USE_MOCK) {
        const updated = await updateAdminUserViaApi(user.id, { status: nextStatus });
        const mapped = mapBackendUser(updated);
        setUsers((prev) => prev.map((u) => (u.id === mapped.id ? mapped : u)));
      } else {
        setUsers((prev) =>
          prev.map((u) => (u.id === user.id ? { ...u, status: nextStatus } : u))
        );
      }
      toast.success(
        `${user.fullName} is now ${nextStatus === 'active' ? 'Active' : 'Suspended'}.`
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not update user status.');
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    setDeleteTarget(null);
    try {
      if (!USE_MOCK) {
        await deleteAdminUserViaApi(target.id);
      }
      setUsers((prev) => prev.filter((u) => u.id !== target.id));
      toast.success(`Removed account ${target.email}.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not delete account.');
    }
  };

  return (
    <DashboardLayout
      role="admin"
      title="User Management"
      subtitle="Inspect registered job seekers, manage account status, and monitor portal access"
    >
      <div className="space-y-6">
        {/* KPI Strip */}
        <div className="grid grid-cols-1 gap-4 sm:gap-6 sm:grid-cols-2 xl:grid-cols-4">
          <Card className="p-6 flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[var(--text-secondary)]">Total Accounts</span>
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--navy)]/10 text-[var(--text-primary)] dark:bg-white/10">
                <Users className="w-4 h-4" />
              </div>
            </div>
            <p className="font-display text-[32px] font-bold leading-none text-[var(--text-primary)] tabular-nums">
              {users.length}
            </p>
          </Card>

          <Card className="p-6 flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[var(--text-secondary)]">Active Users</span>
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--status-low-bg)] text-[var(--emerald)] dark:text-[#66D1B6]">
                <UserCheck className="w-4 h-4" />
              </div>
            </div>
            <p className="font-display text-[32px] font-bold leading-none text-[var(--text-primary)] tabular-nums">
              {activeCount}
            </p>
          </Card>

          <Card className="p-6 flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[var(--text-secondary)]">Suspended</span>
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--status-high-bg)] text-[#DC2626] dark:text-[#F87171]">
                <ShieldBan className="w-4 h-4" />
              </div>
            </div>
            <p className="font-display text-[32px] font-bold leading-none text-[var(--text-primary)] tabular-nums">
              {suspendedCount}
            </p>
          </Card>

          <Card className="p-6 flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[var(--text-secondary)]">Administrators</span>
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--emerald-soft)] text-[var(--emerald)] dark:text-[#66D1B6]">
                <Shield className="w-4 h-4" />
              </div>
            </div>
            <p className="font-display text-[32px] font-bold leading-none text-[var(--text-primary)] tabular-nums">
              {adminCount}
            </p>
          </Card>
        </div>

        {/* Search & Filter Toolbar */}
        <Card className="p-4 sm:p-5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search accounts by name, email, or institution..."
                className="min-h-11 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--surface-card)] pl-9 pr-3.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--cool-gray)] focus:border-[var(--emerald)] focus:outline-none focus:ring-2 focus:ring-[var(--emerald)]/22"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <select
                aria-label="Filter by role"
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value as typeof roleFilter)}
                className="min-h-11 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-card)] px-3 text-xs font-semibold text-[var(--text-primary)]"
              >
                <option value="all">All Roles</option>
                <option value="job_seeker">Job Seekers</option>
                <option value="admin">Administrators</option>
              </select>

              <select
                aria-label="Filter by status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
                className="min-h-11 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-card)] px-3 text-xs font-semibold text-[var(--text-primary)]"
              >
                <option value="all">All Statuses</option>
                <option value="active">Active</option>
                <option value="suspended">Suspended</option>
              </select>

              <Button type="button" variant="secondary" size="md" onClick={loadUsers} disabled={loading}>
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                Refresh
              </Button>
            </div>
          </div>
        </Card>

        {/* Users Table */}
        <Card className="overflow-hidden">
          {filtered.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <p className="text-base font-bold text-[var(--text-primary)]">No matching users</p>
              <p className="text-sm text-[var(--text-muted)]">Adjust your search or role filter.</p>
            </div>
          ) : (
            <div className="enh-table-wrap">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] bg-[var(--surface-bg)] text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    <th>User</th>
                    <th>Role</th>
                    <th>Institution</th>
                    <th>Joined</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)] text-sm">
                  {filtered.map((user) => (
                    <tr key={user.id}>
                      <td>
                        <div className="min-w-0">
                          <p className="font-semibold text-[var(--text-primary)]">{user.fullName}</p>
                          <p className="font-mono text-xs text-[var(--text-muted)]">{user.email}</p>
                        </div>
                      </td>
                      <td>
                        <select
                          aria-label={`Role tier for ${user.email}`}
                          value={user.roleTier || (user.role === 'admin' ? 'admin' : 'user')}
                          disabled={user.id === 'usr-admin-01'}
                          onChange={(e) => void handleRoleTierChange(user, e.target.value as RoleTier)}
                          className="h-8 rounded-md border border-[var(--border-subtle)] bg-[var(--surface-bg)] px-2 text-xs text-[var(--text-primary)]"
                        >
                          <option value="super_admin">Super Admin</option>
                          <option value="admin">Admin</option>
                          <option value="moderator">Moderator</option>
                          <option value="user">User</option>
                        </select>
                      </td>
                      <td className="text-xs text-[var(--text-secondary)]">
                        {user.institution || '—'}
                      </td>
                      <td className="font-mono text-xs text-[var(--text-muted)] tabular-nums">
                        {formatDate(user.joinedAt)}
                      </td>
                      <td>
                        <Badge variant={user.status === 'active' ? 'low' : 'high'}>
                          {user.status === 'active' ? 'Active' : 'Suspended'}
                        </Badge>
                      </td>
                      <td>
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={user.role === 'admin'}
                            onClick={() => handleToggleStatus(user)}
                          >
                            {user.status === 'active' ? (
                              <>
                                <ShieldBan className="w-3.5 h-3.5 text-[#D97706]" />
                                Suspend
                              </>
                            ) : (
                              <>
                                <CheckCircle2 className="w-3.5 h-3.5 text-[var(--emerald)]" />
                                Activate
                              </>
                            )}
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            disabled={user.role === 'admin'}
                            aria-label={`Delete ${user.email}`}
                            onClick={() => setDeleteTarget(user)}
                            className="text-[#DC2626] hover:bg-[var(--status-high-bg)]"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Delete user account?"
        description={
          deleteTarget
            ? `Permanently remove ${deleteTarget.fullName} (${deleteTarget.email}) from the directory?`
            : ''
        }
        confirmLabel="Delete Account"
        onConfirm={confirmDelete}
      />
    </DashboardLayout>
  );
}
