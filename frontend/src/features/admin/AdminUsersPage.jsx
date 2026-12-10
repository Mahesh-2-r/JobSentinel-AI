import React, { useMemo, useState } from 'react';
import { Search, ShieldCheck, UserCheck, UserX } from 'lucide-react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { Reveal } from '@/components/motion/MotionPrimitives';
import { USER_ROLES } from '@/domain/opportunity';
import { useApp } from '@/app/providers/AppProvider';

export function AdminUsersPage() {
  const { adminOverview, adminToggleUserStatus } = useApp();
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusConfirm, setStatusConfirm] = useState(null);

  const users = useMemo(() => {
    if (!adminOverview?.users) return [];
    const q = search.trim().toLowerCase();
    return adminOverview.users.filter((u) => {
      const matchesSearch =
        !q ||
        u.fullName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.companyName || '').toLowerCase().includes(q);
      const matchesRole = roleFilter === 'all' || u.roleType === roleFilter;
      return matchesSearch && matchesRole;
    });
  }, [adminOverview, search, roleFilter]);

  if (!adminOverview) return null;

  return (
    <DashboardLayout
      title="User Management"
      subtitle="Inspect registered student, recruiter, and admin accounts and control account status"
    >
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, or company..."
              className="w-full h-9 pl-9 pr-3 rounded-md bg-card border border-[var(--border-strong)] text-sm text-foreground placeholder:text-[var(--text-subtle)] focus:outline-none focus:border-[var(--brand-primary)]"
            />
          </div>

          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            aria-label="Filter users by role"
            className="h-9 px-3 rounded-md bg-card border border-[var(--border-strong)] text-xs text-muted-foreground focus:outline-none focus:border-[var(--brand-primary)] w-fit"
          >
            <option value="all">All Roles ({adminOverview.users.length})</option>
            <option value={USER_ROLES.STUDENT}>Students / Users</option>
            <option value={USER_ROLES.RECRUITER}>Recruiters</option>
            <option value={USER_ROLES.ADMIN}>Administrators</option>
          </select>
        </div>

        <Reveal className="rounded-lg border border-border bg-card shadow-[var(--shadow-card)] overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="border-border hover:bg-transparent bg-secondary">
                <TableHead className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
                  Account
                </TableHead>
                <TableHead className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
                  Role
                </TableHead>
                <TableHead className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground hidden md:table-cell">
                  Organization
                </TableHead>
                <TableHead className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
                  Status
                </TableHead>
                <TableHead className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground text-right">
                  Actions
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((u) => {
                const isSuspended = u.status === 'Suspended';
                const isAdmin = u.roleType === USER_ROLES.ADMIN;
                return (
                  <TableRow key={u.id} className="border-border hover:bg-secondary/70">
                    <TableCell className="py-3.5">
                      <p className="font-medium text-foreground">{u.fullName}</p>
                      <p className="text-xs font-mono text-muted-foreground">{u.email}</p>
                    </TableCell>
                    <TableCell>
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-mono uppercase border ${
                          isAdmin
                            ? 'bg-[var(--brand-secondary)]/12 border-[var(--brand-secondary)]/35 text-[var(--brand-secondary)]'
                            : u.roleType === USER_ROLES.RECRUITER
                            ? 'bg-[var(--brand-primary)]/12 border-[var(--brand-primary)]/35 text-[var(--brand-primary)]'
                            : 'bg-secondary border-[var(--border-strong)] text-foreground'
                        }`}
                      >
                        {u.roleType}
                      </span>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground hidden md:table-cell">
                      {u.companyName || u.institution || '—'}
                    </TableCell>
                    <TableCell>
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-mono border ${
                          isSuspended
                            ? 'bg-[var(--risk-high-bg)] border-[var(--risk-high-border)] text-[var(--risk-high)]'
                            : 'bg-[var(--brand-primary)]/12 border-[var(--brand-primary)]/35 text-[var(--brand-primary)]'
                        }`}
                      >
                        {u.status || 'Active'}
                      </span>
                    </TableCell>
                    <TableCell className="text-right">
                      {isAdmin ? (
                        <span className="inline-flex items-center gap-1 text-xs text-[var(--text-subtle)]">
                          <ShieldCheck className="w-3.5 h-3.5" /> Protected
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            setStatusConfirm({
                              user: u,
                              nextStatus: isSuspended ? 'Active' : 'Suspended',
                            })
                          }
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-medium transition-colors ${
                            isSuspended
                              ? 'border-[var(--brand-primary)]/35 text-[var(--brand-primary)] hover:bg-[var(--brand-primary)]/12'
                              : 'border-[var(--risk-high-border)] text-[var(--risk-high)] hover:bg-[var(--risk-high-bg)]'
                          }`}
                        >
                          {isSuspended ? (
                            <>
                              <UserCheck className="w-3.5 h-3.5" /> Activate
                            </>
                          ) : (
                            <>
                              <UserX className="w-3.5 h-3.5" /> Suspend
                            </>
                          )}
                        </button>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </Reveal>
      </div>

      <ConfirmDialog
        isOpen={Boolean(statusConfirm)}
        onClose={() => setStatusConfirm(null)}
        onConfirm={() =>
          statusConfirm &&
          adminToggleUserStatus(statusConfirm.user.id, statusConfirm.nextStatus)
        }
        title={
          statusConfirm?.nextStatus === 'Suspended' ? 'Suspend User Account' : 'Reactivate User Account'
        }
        message={
          statusConfirm
            ? `Change status of "${statusConfirm.user.fullName}" (${statusConfirm.user.email}) to ${statusConfirm.nextStatus}?`
            : ''
        }
        confirmLabel={statusConfirm?.nextStatus === 'Suspended' ? 'Suspend Account' : 'Activate'}
      />
    </DashboardLayout>
  );
}
