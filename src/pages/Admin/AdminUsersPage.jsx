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
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { ConfirmDialog } from '../../components/shared/ConfirmDialog';
import { USER_ROLES } from '../../models/opportunity';
import { useApp } from '../../context/AppContext';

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
            <Search className="w-4 h-4 text-[#8F9FA6] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, or company..."
              className="w-full h-9 pl-9 pr-3 rounded-md bg-[#0E1318] border border-[#8F9FA6]/22 text-sm text-[#F2F6F5] placeholder:text-[#586972] focus:outline-none focus:border-[#2EF2B8]"
            />
          </div>

          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            aria-label="Filter users by role"
            className="h-9 px-3 rounded-md bg-[#0E1318] border border-[#8F9FA6]/22 text-xs text-[#8F9FA6] focus:outline-none focus:border-[#2EF2B8] w-fit"
          >
            <option value="all">All Roles ({adminOverview.users.length})</option>
            <option value={USER_ROLES.STUDENT}>Students / Users</option>
            <option value={USER_ROLES.RECRUITER}>Recruiters</option>
            <option value={USER_ROLES.ADMIN}>Administrators</option>
          </select>
        </div>

        <div className="rounded-lg border border-[#8F9FA6]/16 bg-[#0E1318] overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="border-[#8F9FA6]/14 hover:bg-transparent bg-[#141B22]">
                <TableHead className="text-[11px] font-mono uppercase tracking-wider text-[#8F9FA6]">
                  Account
                </TableHead>
                <TableHead className="text-[11px] font-mono uppercase tracking-wider text-[#8F9FA6]">
                  Role
                </TableHead>
                <TableHead className="text-[11px] font-mono uppercase tracking-wider text-[#8F9FA6] hidden md:table-cell">
                  Organization
                </TableHead>
                <TableHead className="text-[11px] font-mono uppercase tracking-wider text-[#8F9FA6]">
                  Status
                </TableHead>
                <TableHead className="text-[11px] font-mono uppercase tracking-wider text-[#8F9FA6] text-right">
                  Actions
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((u) => {
                const isSuspended = u.status === 'Suspended';
                const isAdmin = u.roleType === USER_ROLES.ADMIN;
                return (
                  <TableRow key={u.id} className="border-[#8F9FA6]/12 hover:bg-[#141B22]/70">
                    <TableCell className="py-3.5">
                      <p className="font-medium text-[#F2F6F5]">{u.fullName}</p>
                      <p className="text-xs font-mono text-[#8F9FA6]">{u.email}</p>
                    </TableCell>
                    <TableCell>
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-mono uppercase border ${
                          isAdmin
                            ? 'bg-[#C8FF3D]/12 border-[#C8FF3D]/35 text-[#C8FF3D]'
                            : u.roleType === USER_ROLES.RECRUITER
                            ? 'bg-[#2EF2B8]/12 border-[#2EF2B8]/35 text-[#2EF2B8]'
                            : 'bg-[#141B22] border-[#8F9FA6]/30 text-[#F2F6F5]'
                        }`}
                      >
                        {u.roleType}
                      </span>
                    </TableCell>
                    <TableCell className="text-xs text-[#8F9FA6] hidden md:table-cell">
                      {u.companyName || u.institution || '—'}
                    </TableCell>
                    <TableCell>
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-mono border ${
                          isSuspended
                            ? 'bg-[#FF4D6A]/12 border-[#FF4D6A]/35 text-[#FF4D6A]'
                            : 'bg-[#2EF2B8]/12 border-[#2EF2B8]/35 text-[#2EF2B8]'
                        }`}
                      >
                        {u.status || 'Active'}
                      </span>
                    </TableCell>
                    <TableCell className="text-right">
                      {isAdmin ? (
                        <span className="inline-flex items-center gap-1 text-xs text-[#586972]">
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
                              ? 'border-[#2EF2B8]/35 text-[#2EF2B8] hover:bg-[#2EF2B8]/12'
                              : 'border-[#FF4D6A]/35 text-[#FF4D6A] hover:bg-[#FF4D6A]/12'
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
        </div>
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
