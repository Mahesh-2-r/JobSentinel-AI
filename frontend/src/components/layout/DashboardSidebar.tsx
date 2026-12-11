import { motion, useReducedMotion } from 'motion/react';
import {
  Activity,
  Bookmark,
  BookOpen,
  Database,
  Flag,
  History,
  LayoutDashboard,
  ScanSearch,
  Settings,
  ShieldAlert,
  User,
  Users,
} from 'lucide-react';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from '@/components/ui/sheet';
import type { UserRole } from '@/types/auth.types';
import { SidebarHeader } from './SidebarHeader';
import {
  SidebarNavigationItem,
  type SidebarNavItemConfig,
} from './SidebarNavigationItem';
import { SidebarTooltipProvider } from './SidebarTooltip';

export const JOB_SEEKER_NAV_ITEMS: SidebarNavItemConfig[] = [
  { to: '/job-seeker/dashboard', label: 'Overview', icon: LayoutDashboard },
  { to: '/job-seeker/scan', label: 'Scan a Job', icon: ScanSearch },
  { to: '/job-seeker/history', label: 'Scan History', icon: History },
  { to: '/job-seeker/saved-jobs', label: 'Saved Jobs', icon: Bookmark },
  { to: '/job-seeker/report-scam', label: 'Report a Scam', icon: Flag },
  {
    to: '/job-seeker/safety-guidelines',
    label: 'Safety Guidelines',
    icon: BookOpen,
    comingSoon: false,
  },
  { to: '/job-seeker/profile', label: 'My Profile', icon: User },
  { to: '/job-seeker/settings', label: 'Settings', icon: Settings },
];

export const ADMIN_NAV_ITEMS: SidebarNavItemConfig[] = [
  { to: '/admin/dashboard', label: 'Overview', icon: LayoutDashboard },
  { to: '/admin/users', label: 'User Management', icon: Users },
  { to: '/admin/jobs', label: 'Job Monitoring', icon: ShieldAlert },
  { to: '/admin/scam-reports', label: 'Scam Reports', icon: Flag },
  { to: '/admin/datasets', label: 'Dataset Management', icon: Database },
  { to: '/admin/models', label: 'Model Monitoring', icon: Activity },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
];

export const NAV_ITEMS_BY_ROLE: Record<UserRole, SidebarNavItemConfig[]> = {
  job_seeker: JOB_SEEKER_NAV_ITEMS,
  admin: ADMIN_NAV_ITEMS,
};

export interface DashboardSidebarProps {
  role?: UserRole;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const EXPANDED_WIDTH_PX = 272;
const COLLAPSED_WIDTH_PX = 80;

/**
 * Collapsible workspace sidebar shared across role portals.
 * Uses Motion for desktop collapse/expand transitions and an off-canvas drawer on mobile.
 */
export function DashboardSidebar({
  role = 'job_seeker',
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}: DashboardSidebarProps) {
  const prefersReducedMotion = useReducedMotion();
  const navItems = NAV_ITEMS_BY_ROLE[role] ?? JOB_SEEKER_NAV_ITEMS;
  const navAriaLabel = role === 'admin' ? 'Admin workspace navigation' : 'Job Seeker workspace navigation';

  const widthTransition = prefersReducedMotion
    ? { duration: 0 }
    : { duration: 0.24, ease: [0.22, 1, 0.36, 1] as const };

  return (
    <>
      <SidebarTooltipProvider>
        <motion.aside
          initial={false}
          animate={{ width: collapsed ? COLLAPSED_WIDTH_PX : EXPANDED_WIDTH_PX }}
          transition={widthTransition}
          aria-label="Workspace sidebar"
          className="hidden lg:flex shrink-0 sticky top-0 h-screen flex-col overflow-hidden border-r border-[var(--navy-border)] bg-[var(--navy)] text-white select-none"
        >
          <SidebarHeader
            collapsed={collapsed}
            onToggleCollapse={onToggleCollapse}
            showCollapseControl={true}
          />

          <nav
            aria-label={navAriaLabel}
            className="flex-1 overflow-y-auto overflow-x-hidden px-3 py-4 space-y-1.5"
          >
            {navItems.map((item) => (
              <SidebarNavigationItem
                key={item.to}
                item={item}
                collapsed={collapsed}
                layoutScopeId={`desktop-${role}`}
              />
            ))}
          </nav>
        </motion.aside>
      </SidebarTooltipProvider>

      <Sheet open={mobileOpen} onOpenChange={(open) => !open && onCloseMobile()}>
        <SheetContent
          side="left"
          showCloseButton={false}
          className="w-[272px] max-w-[85vw] border-r border-[var(--navy-border)] bg-[var(--navy)] text-white p-0 gap-0 lg:hidden"
        >
          <SheetTitle className="sr-only">
            {role === 'admin' ? 'Admin Sidebar' : 'Job Seeker Sidebar'}
          </SheetTitle>
          <SheetDescription className="sr-only">
            Navigate between workspace sections.
          </SheetDescription>

          <div className="flex h-full flex-col bg-[var(--navy)] text-white safe-area-inset-top safe-area-inset-bottom">
            <SidebarHeader
              collapsed={false}
              showCollapseControl={false}
              onCloseMobile={onCloseMobile}
            />

            <nav
              aria-label={navAriaLabel}
              className="flex-1 overflow-y-auto overflow-x-hidden px-3 py-4 space-y-1.5"
            >
              {navItems.map((item) => (
                <SidebarNavigationItem
                  key={item.to}
                  item={item}
                  collapsed={false}
                  layoutScopeId={`mobile-${role}`}
                  onNavigate={onCloseMobile}
                />
              ))}
            </nav>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}

