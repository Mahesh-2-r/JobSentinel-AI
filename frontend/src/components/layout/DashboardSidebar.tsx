import { motion, useReducedMotion } from 'motion/react';
import {
  Activity,
  BadgeDollarSign,
  BellRing,
  Bookmark,
  BookOpen,
  Box,
  Cpu,
  Dna,
  FileSearch,
  Flag,
  FlaskConical,
  FolderKanban,
  Globe,
  HeartPulse,
  History,
  LayoutDashboard,
  Lock,
  Network,
  Radar,
  ScanSearch,
  ScrollText,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  TrendingUp,
  User,
  UserCheck,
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

export interface SidebarNavGroup {
  section: string;
  items: SidebarNavItemConfig[];
}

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

export const ADMIN_NAV_GROUPS: SidebarNavGroup[] = [
  {
    section: 'COMMAND CENTER',
    items: [
      { to: '/admin/dashboard', label: 'Global Overview', icon: LayoutDashboard },
      { to: '/admin/threat-pulse', label: 'Threat Pulse', icon: Radar },
      { to: '/admin/threat-map', label: 'Threat Intel Map', icon: Globe },
    ],
  },
  {
    section: 'INVESTIGATIONS',
    items: [
      { to: '/admin/scam-network', label: 'Scam Network Explorer', icon: Network },
      { to: '/admin/scam-dna', label: 'Scam DNA Laboratory', icon: Dna },
      { to: '/admin/recruiter-intel', label: 'Recruiter Identity', icon: UserCheck },
      { to: '/admin/cases', label: 'Case Management', icon: FolderKanban },
      { to: '/admin/black-box', label: 'The Black Box', icon: Box },
    ],
  },
  {
    section: 'AI INTELLIGENCE',
    items: [
      { to: '/admin/ai-decisions', label: 'AI Decision Room', icon: Cpu },
      { to: '/admin/datasets', label: 'Salary Intelligence', icon: BadgeDollarSign },
      { to: '/admin/models', label: 'AI Evaluation Studio', icon: FlaskConical },
      { to: '/admin/threat-forecast', label: 'Threat Forecasting', icon: TrendingUp },
      { to: '/admin/rules', label: 'Detection Rules', icon: Sliders },
    ],
  },
  {
    section: 'STUDENT PROTECTION',
    items: [
      { to: '/admin/scam-reports', label: 'Community Intel', icon: Flag },
      { to: '/admin/incidents', label: 'Incident Response', icon: ShieldAlert },
      { to: '/admin/safety-alerts', label: 'Safety Alerts', icon: BellRing },
    ],
  },
  {
    section: 'SYSTEM CONTROL',
    items: [
      { to: '/admin/users', label: 'User Management', icon: Users },
      { to: '/admin/security', label: 'Security & Permissions', icon: Lock },
      { to: '/admin/audit-logs', label: 'Audit Logs', icon: ScrollText },
      { to: '/admin/system-health', label: 'System Health', icon: HeartPulse },
      { to: '/admin/settings', label: 'Settings', icon: Settings },
    ],
  },
];

export const ADMIN_NAV_ITEMS: SidebarNavItemConfig[] = ADMIN_NAV_GROUPS.flatMap(
  (group) => group.items
);

export const NAV_ITEMS_BY_ROLE: Record<UserRole, SidebarNavItemConfig[]> = {
  job_seeker: JOB_SEEKER_NAV_ITEMS,
  admin: ADMIN_NAV_ITEMS,
};

// Reference unused icons safely for legacy tree-shaking compatibility
void Activity;
void FileSearch;
void ShieldCheck;

export interface DashboardSidebarProps {
  role?: UserRole;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const EXPANDED_WIDTH_PX = 272;
const COLLAPSED_WIDTH_PX = 80;

export function DashboardSidebar({
  role = 'job_seeker',
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}: DashboardSidebarProps) {
  const prefersReducedMotion = useReducedMotion();
  const navItems = NAV_ITEMS_BY_ROLE[role] ?? JOB_SEEKER_NAV_ITEMS;
  const navAriaLabel =
    role === 'admin' ? 'Admin workspace navigation' : 'Job Seeker workspace navigation';

  const widthTransition = prefersReducedMotion
    ? { duration: 0 }
    : { duration: 0.24, ease: [0.22, 1, 0.36, 1] as const };

  const renderNavBody = (layoutPrefix: string, isCollapsed: boolean, onNav?: () => void) => {
    if (role !== 'admin') {
      return navItems.map((item) => (
        <SidebarNavigationItem
          key={item.to}
          item={item}
          collapsed={isCollapsed}
          layoutScopeId={`${layoutPrefix}-${role}`}
          onNavigate={onNav}
        />
      ));
    }

    return ADMIN_NAV_GROUPS.map((group) => (
      <div key={group.section} className="space-y-1 pb-2">
        {!isCollapsed ? (
          <p className="px-3 pt-2 pb-1 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#F2B8CB]">
            {group.section}
          </p>
        ) : (
          <div className="mx-3 my-1.5 border-t border-white/10" aria-hidden="true" />
        )}
        {group.items.map((item) => (
          <SidebarNavigationItem
            key={item.to}
            item={item}
            collapsed={isCollapsed}
            layoutScopeId={`${layoutPrefix}-${role}`}
            onNavigate={onNav}
          />
        ))}
      </div>
    ));
  };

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
            className="flex-1 overflow-y-auto overflow-x-hidden px-3 py-3 space-y-1"
          >
            {renderNavBody('desktop', collapsed)}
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
              className="flex-1 overflow-y-auto overflow-x-hidden px-3 py-3 space-y-1"
            >
              {renderNavBody('mobile', false, onCloseMobile)}
            </nav>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
