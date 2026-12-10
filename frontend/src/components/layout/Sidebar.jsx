import React, { useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  Bookmark,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Flag,
  History,
  LayoutDashboard,
  LogOut,
  PlusCircle,
  ScanSearch,
  UserCircle,
  Users,
} from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Sheet, SheetContent } from '@/components/ui/sheet';
import { StatusIndicator } from '@/components/ui/status-indicator';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Logo, LogoMark } from '@/components/common/Logo';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { USER_ROLES } from '@/domain/opportunity';
import { useApp } from '@/app/providers/AppProvider';

const STUDENT_NAV = [
  { to: '/student/dashboard', aliases: ['/dashboard'], label: 'Overview', icon: LayoutDashboard },
  { to: '/analyze', aliases: ['/student/analyze'], label: 'Check a Job', icon: ScanSearch },
  { to: '/history', aliases: ['/student/history'], label: 'Scan History', icon: History },
  { to: '/saved', aliases: ['/student/saved'], label: 'Saved Jobs', icon: Bookmark },
  { to: '/report', aliases: ['/student/report'], label: 'Report a Scam', icon: Flag },
  { to: '/awareness', aliases: ['/student/awareness'], label: 'Safety Guide', icon: BookOpen },
  { to: '/settings', aliases: ['/profile', '/student/profile'], label: 'Profile', icon: UserCircle },
];

const RECRUITER_NAV = [
  { to: '/recruiter/dashboard', label: 'Recruiter Overview', icon: LayoutDashboard },
  { to: '/recruiter/submit', label: 'Submit Job Listing', icon: PlusCircle },
  { to: '/recruiter/listings', label: 'Manage Listings', icon: ClipboardList },
  { to: '/recruiter/profile', label: 'Profile & Company', icon: UserCircle },
];

const ADMIN_NAV = [
  { to: '/admin/dashboard', label: 'Admin Overview', icon: LayoutDashboard },
  { to: '/admin/users', label: 'User Management', icon: Users },
  { to: '/admin/reports', label: 'Scam Reports', icon: Flag },
  { to: '/admin/listings', label: 'Job Listings', icon: ClipboardList },
  { to: '/admin/profile', label: 'Profile', icon: UserCircle },
];

function SidebarContent({ collapsed = false, onToggleCollapse, onCloseMobile, onLogoutClick }) {
  const { user, verifiedRole, savedIds, reports, recruiterListings, adminOverview } = useApp();
  const location = useLocation();

  const navItems =
    verifiedRole === USER_ROLES.ADMIN
      ? ADMIN_NAV
      : verifiedRole === USER_ROLES.RECRUITER
      ? RECRUITER_NAV
      : STUDENT_NAV;

  const profileRoute =
    verifiedRole === USER_ROLES.ADMIN
      ? '/admin/profile'
      : verifiedRole === USER_ROLES.RECRUITER
      ? '/recruiter/profile'
      : '/settings';

  const roleHeaderLabel =
    verifiedRole === USER_ROLES.ADMIN
      ? 'Admin Console'
      : verifiedRole === USER_ROLES.RECRUITER
      ? 'Recruiter Portal'
      : 'Student Console';

  const getBadgeCount = (to) => {
    if (to === '/saved') return savedIds.length;
    if (to === '/report') return reports.length;
    if (to === '/recruiter/listings') return recruiterListings.length;
    if (to === '/admin/reports') return adminOverview?.metrics?.reportedScams || 0;
    if (to === '/admin/listings') return adminOverview?.listings?.length || 0;
    return 0;
  };

  return (
    <TooltipProvider delayDuration={150}>
      <div className="flex flex-col h-full bg-[var(--bg-sidebar)] border-r border-border select-none">
        {/* Brand + Collapse Toggle */}
        <div className="h-16 px-4 flex items-center justify-between border-b border-border shrink-0">
          {!collapsed ? (
            <Link to="/" onClick={onCloseMobile} className="overflow-hidden">
              <Logo size="sm" />
            </Link>
          ) : (
            <Link
              to="/"
              onClick={onCloseMobile}
              title="ScamShield AI"
              className="mx-auto"
            >
              <LogoMark size="sm" />
            </Link>
          )}

          {onToggleCollapse && (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="hidden lg:inline-flex p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
            >
              {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            </button>
          )}
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 px-2.5 py-5 space-y-1 overflow-y-auto">
          {!collapsed && (
            <div className="px-2.5 pb-2.5 flex items-center justify-between">
              <span className="text-[10px] font-mono font-semibold uppercase tracking-wider text-[var(--text-subtle)]">
                {roleHeaderLabel}
              </span>
              <StatusIndicator state="active" size="sm" />
            </div>
          )}

          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              location.pathname === item.to ||
              (item.aliases && item.aliases.includes(location.pathname));

            const badgeCount = getBadgeCount(item.to);

            const linkNode = (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={onCloseMobile}
                className={`group relative flex items-center ${
                  collapsed ? 'justify-center px-2' : 'justify-between px-3'
                } py-2.5 rounded-md text-sm font-medium transition-colors ${
                  isActive ? 'text-foreground' : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="sidebar-active-indicator"
                    transition={{ type: 'spring', stiffness: 360, damping: 32 }}
                    className="absolute inset-0 rounded-md bg-secondary border border-[var(--brand-primary)]/40"
                  />
                )}
                <span className="relative z-10 flex items-center gap-3 min-w-0">
                  <Icon
                    className={`w-4 h-4 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5 ${
                      isActive ? 'text-[var(--brand-primary)]' : ''
                    }`}
                  />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </span>
                {!collapsed && badgeCount > 0 && (
                  <span className="relative z-10 text-[10px] font-mono px-1.5 py-0.5 rounded bg-[var(--brand-primary)]/12 border border-[var(--brand-primary)]/35 text-[var(--brand-primary)]">
                    {badgeCount}
                  </span>
                )}
              </NavLink>
            );

            if (collapsed) {
              return (
                <Tooltip key={item.to}>
                  <TooltipTrigger asChild>{linkNode}</TooltipTrigger>
                  <TooltipContent
                    side="right"
                    className="bg-card border-[var(--border-strong)] text-foreground text-xs"
                  >
                    {item.label}
                  </TooltipContent>
                </Tooltip>
              );
            }
            return linkNode;
          })}
        </nav>

        {/* Bottom User Profile & Logout */}
        <div className="p-2.5 border-t border-border space-y-2 shrink-0">
          <Link
            to={profileRoute}
            onClick={onCloseMobile}
            className={`flex items-center ${
              collapsed ? 'justify-center p-2' : 'gap-3 p-2.5'
            } rounded-lg bg-card hover:bg-secondary border border-border transition-colors`}
          >
            <Avatar className="w-8 h-8 rounded-md border border-[var(--brand-primary)]/40 shrink-0">
              <AvatarFallback className="rounded-md bg-[var(--brand-primary)] text-xs font-bold text-[var(--brand-primary-ink)]">
                {user.avatarInitials}
              </AvatarFallback>
            </Avatar>
            {!collapsed && (
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-foreground truncate">{user.fullName}</p>
                <p className="text-[11px] text-muted-foreground truncate">{user.email}</p>
              </div>
            )}
          </Link>

          <button
            type="button"
            onClick={onLogoutClick}
            title="Sign Out"
            className={`w-full flex items-center ${
              collapsed ? 'justify-center px-2' : 'gap-2.5 px-3'
            } py-2 rounded-md text-xs font-medium text-muted-foreground hover:text-[var(--risk-high)] hover:bg-[var(--risk-high-bg)] transition-colors`}
          >
            <LogOut className="w-3.5 h-3.5 shrink-0" />
            {!collapsed && <span>Sign Out</span>}
          </button>
        </div>
      </div>
    </TooltipProvider>
  );
}

export function Sidebar({ mobileOpen, onCloseMobile }) {
  const { signOutDemo } = useApp();
  const [collapsed, setCollapsed] = useState(false);
  const [logoutConfirm, setLogoutConfirm] = useState(false);
  const navigate = useNavigate();

  const handleConfirmLogout = () => {
    signOutDemo();
    onCloseMobile?.();
    navigate('/login');
  };

  return (
    <>
      <aside
        style={{ width: collapsed ? 76 : 256 }}
        className="hidden lg:block shrink-0 h-screen sticky top-0 z-30 transition-[width] duration-200 ease-out"
      >
        <SidebarContent
          collapsed={collapsed}
          onToggleCollapse={() => setCollapsed((p) => !p)}
          onLogoutClick={() => setLogoutConfirm(true)}
        />
      </aside>

      <Sheet open={mobileOpen} onOpenChange={(open) => !open && onCloseMobile?.()}>
        <SheetContent side="left" showCloseButton={false} className="p-0 w-72 bg-[var(--bg-sidebar)] border-border">
          <SidebarContent
            onCloseMobile={onCloseMobile}
            onLogoutClick={() => setLogoutConfirm(true)}
          />
        </SheetContent>
      </Sheet>

      <ConfirmDialog
        isOpen={logoutConfirm}
        onClose={() => setLogoutConfirm(false)}
        onConfirm={handleConfirmLogout}
        title="Sign Out"
        message="Sign out of your ScamShield AI session and return to the sign-in screen?"
        confirmLabel="Sign Out"
      />
    </>
  );
}
