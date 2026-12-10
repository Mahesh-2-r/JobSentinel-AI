import React, { useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  Bookmark,
  ChevronLeft,
  ChevronRight,
  History,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  ScanSearch,
  Settings,
  ShieldAlert,
} from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Sheet, SheetContent } from '@/components/ui/sheet';
import { StatusIndicator } from '@/components/ui/status-indicator';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Logo } from '@/components/common/Logo';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { useApp } from '@/app/providers/AppProvider';

const SIDEBAR_ITEMS = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { to: '/analyze', label: 'Analyze Opportunity', icon: ScanSearch },
  { to: '/history', label: 'Analysis History', icon: History },
  { to: '/saved', label: 'Saved Opportunities', icon: Bookmark },
  { to: '/awareness', label: 'Scam Awareness', icon: ShieldAlert },
  { to: '/settings', label: 'Settings', icon: Settings },
  { to: '/support', label: 'Help & Support', icon: HelpCircle },
];

function SidebarContent({ collapsed = false, onToggleCollapse, onCloseMobile, onLogoutClick }) {
  const { user, savedIds } = useApp();
  const location = useLocation();

  return (
    <TooltipProvider delayDuration={150}>
      <div className="flex flex-col h-full bg-[#090D11] border-r border-[#8F9FA6]/16 select-none">
        {/* Brand + Collapse Toggle */}
        <div className="h-16 px-4 flex items-center justify-between border-b border-[#8F9FA6]/16 shrink-0">
          {!collapsed ? (
            <Link to="/" onClick={onCloseMobile} className="overflow-hidden">
              <Logo size="sm" />
            </Link>
          ) : (
            <Link
              to="/"
              onClick={onCloseMobile}
              title="ScamShield AI"
              className="mx-auto flex items-center justify-center w-8 h-8 rounded-md bg-[#0E1318] border border-[#2EF2B8]/40 text-[#2EF2B8] font-display font-bold text-xs"
            >
              SS
            </Link>
          )}

          {onToggleCollapse && (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="hidden lg:inline-flex p-1.5 rounded-md text-[#8F9FA6] hover:text-[#F2F6F5] hover:bg-[#141B22] transition-colors"
            >
              {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            </button>
          )}
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 px-2.5 py-5 space-y-1 overflow-y-auto">
          {!collapsed && (
            <div className="px-2.5 pb-2.5 flex items-center justify-between">
              <span className="text-[10px] font-mono font-semibold uppercase tracking-wider text-[#586972]">
                Command Console
              </span>
              <StatusIndicator state="active" size="sm" />
            </div>
          )}

          {SIDEBAR_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.to;

            const linkNode = (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={onCloseMobile}
                className={`group relative flex items-center ${
                  collapsed ? 'justify-center px-2' : 'justify-between px-3'
                } py-2.5 rounded-md text-sm font-medium transition-colors ${
                  isActive ? 'text-[#F2F6F5]' : 'text-[#8F9FA6] hover:text-[#F2F6F5]'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="sidebar-active-indicator"
                    transition={{ type: 'spring', stiffness: 360, damping: 32 }}
                    className="absolute inset-0 rounded-md bg-[#141B22] border border-[#2EF2B8]/40"
                  />
                )}
                <span className="relative z-10 flex items-center gap-3 min-w-0">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? 'text-[#2EF2B8]' : ''
                    }`}
                  />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </span>
                {!collapsed && item.to === '/saved' && savedIds.length > 0 && (
                  <span className="relative z-10 text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#2EF2B8]/12 border border-[#2EF2B8]/35 text-[#2EF2B8]">
                    {savedIds.length}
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
                    className="bg-[#0E1318] border-[#8F9FA6]/25 text-[#F2F6F5] text-xs"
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
        <div className="p-2.5 border-t border-[#8F9FA6]/16 space-y-2 shrink-0">
          <Link
            to="/settings"
            onClick={onCloseMobile}
            className={`flex items-center ${
              collapsed ? 'justify-center p-2' : 'gap-3 p-2.5'
            } rounded-lg bg-[#0E1318] hover:bg-[#141B22] border border-[#8F9FA6]/16 transition-colors`}
          >
            <Avatar className="w-8 h-8 rounded-md border border-[#2EF2B8]/40 shrink-0">
              <AvatarFallback className="rounded-md bg-[#2EF2B8] text-xs font-bold text-[#080B0E]">
                {user.avatarInitials}
              </AvatarFallback>
            </Avatar>
            {!collapsed && (
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-[#F2F6F5] truncate">{user.fullName}</p>
                <p className="text-[11px] text-[#8F9FA6] truncate">{user.role}</p>
              </div>
            )}
          </Link>

          <button
            type="button"
            onClick={onLogoutClick}
            title="Sign Out"
            className={`w-full flex items-center ${
              collapsed ? 'justify-center px-2' : 'gap-2.5 px-3'
            } py-2 rounded-md text-xs font-medium text-[#8F9FA6] hover:text-[#FF4D6A] hover:bg-[#FF4D6A]/10 transition-colors`}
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
        <SheetContent side="left" showCloseButton={false} className="p-0 w-72 bg-[#090D11] border-[#8F9FA6]/20">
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
        message="Sign out of the ScamShield AI demo workspace and return to the login screen?"
        confirmLabel="Sign Out"
      />
    </>
  );
}
