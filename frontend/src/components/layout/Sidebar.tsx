import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Activity,
  Bookmark,
  BookOpen,
  Database,
  Flag,
  History,
  LayoutDashboard,
  LogOut,
  ScanSearch,
  Settings,
  ShieldAlert,
  User,
  Users,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { Logo } from '@/components/common/Logo';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from '@/components/ui/sheet';
import { useAuth } from '@/context/AuthContext';
import { cn } from '@/lib/utils';

const JOB_SEEKER_NAV_ITEMS = [
  { to: '/job-seeker/dashboard', label: 'Overview', icon: LayoutDashboard },
  { to: '/job-seeker/scan', label: 'Scan a Job', icon: ScanSearch },
  { to: '/job-seeker/history', label: 'Scan History', icon: History },
  { to: '/job-seeker/saved-jobs', label: 'Saved Jobs', icon: Bookmark, comingSoon: true },
  { to: '/job-seeker/report-scam', label: 'Report a Scam', icon: Flag },
  { to: '/job-seeker/safety-guidelines', label: 'Safety Guidelines', icon: BookOpen, comingSoon: true },
  { to: '/job-seeker/profile', label: 'My Profile', icon: User, comingSoon: true },
  { to: '/job-seeker/settings', label: 'Settings', icon: Settings, comingSoon: true },
];

const ADMIN_NAV_ITEMS = [
  { to: '/admin/dashboard', label: 'Overview', icon: LayoutDashboard },
  { to: '/admin/users', label: 'User Management', icon: Users, comingSoon: true },
  { to: '/admin/jobs', label: 'Job Monitoring', icon: ShieldAlert, comingSoon: true },
  { to: '/admin/scam-reports', label: 'Scam Reports', icon: Flag },
  { to: '/admin/datasets', label: 'Dataset Management', icon: Database, comingSoon: true },
  { to: '/admin/models', label: 'Model Monitoring', icon: Activity, comingSoon: true },
  { to: '/admin/settings', label: 'Settings', icon: Settings, comingSoon: true },
];

interface SidebarProps {
  role?: 'job_seeker' | 'admin';
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

function SidebarInner({
  role = 'job_seeker',
  onNavigate,
}: {
  role?: 'job_seeker' | 'admin';
  onNavigate?: () => void;
}) {
  const { session, signOut } = useAuth();
  const navigate = useNavigate();

  const items = role === 'admin' ? ADMIN_NAV_ITEMS : JOB_SEEKER_NAV_ITEMS;

  const handleLogout = () => {
    onNavigate?.();
    navigate('/', { replace: true });
    signOut();
    toast.info('Signed out of your workspace.');
  };

  return (
    <div className="flex h-full flex-col bg-[#111827] text-slate-200 border-r border-[#1E293B]">
      <div className="flex h-16 items-center justify-between border-b border-white/10 px-5 shrink-0">
        <Link to="/" onClick={onNavigate} className="overflow-hidden">
          <Logo size="sm" inverted />
        </Link>
        {onNavigate && (
          <button
            type="button"
            onClick={onNavigate}
            aria-label="Close sidebar"
            className="lg:hidden rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <div className="px-4 py-3 border-b border-white/10">
        <p className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
          {role === 'admin' ? 'Admin Moderation Console' : 'Job Seeker Workspace'}
        </p>
        <p className="mt-0.5 truncate text-sm font-semibold text-white">
          {session.fullName || (role === 'admin' ? 'Administrator' : 'Job Seeker')}
        </p>
        <p className="truncate text-xs text-slate-400">{session.email}</p>
      </div>

      <nav
        aria-label={role === 'admin' ? 'Admin sidebar' : 'Job Seeker sidebar'}
        className="flex-1 overflow-y-auto px-3 py-4 space-y-1"
      >
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={onNavigate}
              className={({ isActive }) =>
                cn(
                  'flex items-center justify-between gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium transition-[transform,background-color,color] duration-150 active:scale-[0.99] motion-reduce:transform-none',
                  isActive
                    ? 'bg-[#2563EB] text-white'
                    : 'text-slate-300 hover:bg-white/8 hover:text-white'
                )
              }
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </span>
              {item.comingSoon && (
                <span className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wide text-slate-300 shrink-0">
                  Soon
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div className="border-t border-white/10 p-3">
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium text-rose-300 hover:bg-rose-500/15 hover:text-rose-200 transition-[transform,background-color,color] duration-150 active:scale-[0.98] motion-reduce:transform-none cursor-pointer"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );
}

export function Sidebar({ role = 'job_seeker', mobileOpen, onCloseMobile }: SidebarProps) {
  return (
    <>
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        <SidebarInner role={role} />
      </aside>

      <Sheet open={mobileOpen} onOpenChange={(open) => !open && onCloseMobile()}>
        <SheetContent
          side="left"
          showCloseButton={false}
          className="w-72 max-w-[85vw] border-r border-[#1E293B] bg-[#111827] p-0 gap-0 lg:hidden"
        >
          <SheetTitle className="sr-only">
            {role === 'admin' ? 'Admin Sidebar' : 'Job Seeker Sidebar'}
          </SheetTitle>
          <SheetDescription className="sr-only">
            Navigate between workspace sections or sign out.
          </SheetDescription>
          <SidebarInner role={role} onNavigate={onCloseMobile} />
        </SheetContent>
      </Sheet>
    </>
  );
}
