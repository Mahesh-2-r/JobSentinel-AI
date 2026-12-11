import { Link, useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  Flag,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  ScanSearch,
  Settings,
  User,
} from 'lucide-react';
import { toast } from 'sonner';
import { ThemeToggle } from '@/components/common/ThemeToggle';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useAuth } from '@/context/AuthContext';
import type { UserRole } from '@/types/auth.types';

interface DashboardHeaderProps {
  role?: UserRole;
  title: string;
  subtitle?: string;
  onOpenMobileSidebar: () => void;
}

function getUserInitials(fullName: string | null | undefined, role: UserRole): string {
  const trimmed = fullName?.trim();
  if (!trimmed) {
    return role === 'admin' ? 'AD' : 'JS';
  }
  const parts = trimmed.split(/\s+/).filter(Boolean);
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function DashboardHeader({
  role = 'job_seeker',
  title,
  subtitle,
  onOpenMobileSidebar,
}: DashboardHeaderProps) {
  const { session, signOut } = useAuth();
  const navigate = useNavigate();

  const displayName =
    session.fullName || (role === 'admin' ? 'System Administrator' : 'Job Seeker');
  const displayEmail =
    session.email || (role === 'admin' ? 'admin@jobsentinel.ai' : 'user@jobsentinel.ai');
  const roleLabel = role === 'admin' ? 'Admin Console' : 'Job Seeker';
  const initials = getUserInitials(session.fullName, role);

  const handleLogout = () => {
    navigate('/', { replace: true });
    signOut();
    toast.info('Signed out of your workspace.');
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--surface-card)] px-4 sm:px-6 lg:px-8 transition-colors duration-150">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileSidebar}
          aria-label="Open navigation menu"
          className="lg:hidden inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--text-primary)] hover:bg-[var(--surface-muted)] transition-transform active:scale-95 motion-reduce:transform-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] cursor-pointer"
        >
          <Menu className="w-5 h-5" aria-hidden="true" />
        </button>

        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="truncate text-base font-bold text-[var(--text-primary)] sm:text-lg">
              {title}
            </h1>
            <Badge
              variant={role === 'admin' ? 'high' : 'primary'}
              className="hidden sm:inline-flex font-mono text-[10px]"
            >
              {roleLabel}
            </Badge>
          </div>
          {subtitle && (
            <p className="hidden sm:block truncate text-xs text-[var(--text-muted)]">
              {subtitle}
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2.5 shrink-0">
        <ThemeToggle />

        {role === 'admin' ? (
          <Button asChild variant="primary" size="sm">
            <Link to="/admin/scam-reports">
              <Flag className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Review Reports</span>
              <span className="sm:hidden">Reports</span>
            </Link>
          </Button>
        ) : (
          <Button asChild variant="primary" size="sm">
            <Link to="/job-seeker/scan">
              <ScanSearch className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Quick Scan</span>
              <span className="sm:hidden">Scan</span>
            </Link>
          </Button>
        )}

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label={`Account menu for ${displayName}`}
              className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-2 py-1.5 text-xs text-[var(--text-primary)] hover:bg-[var(--surface-muted)] hover:border-[var(--border-strong)] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--surface-bg)] cursor-pointer"
            >
              <span
                aria-hidden="true"
                className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#2563EB] text-[11px] font-bold text-white shadow-2xs"
              >
                {initials}
              </span>
              <span className="hidden md:inline max-w-[136px] truncate font-semibold text-[var(--text-primary)]">
                {displayName}
              </span>
              <ChevronDown
                className="hidden sm:inline w-3.5 h-3.5 text-[var(--text-muted)] shrink-0"
                aria-hidden="true"
              />
            </button>
          </DropdownMenuTrigger>

          <DropdownMenuContent align="end" className="w-64">
            <DropdownMenuLabel className="py-2">
              <div className="flex items-start gap-2.5">
                <span
                  aria-hidden="true"
                  className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#2563EB] text-xs font-bold text-white"
                >
                  {initials}
                </span>
                <div className="min-w-0 flex-1 space-y-0.5">
                  <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
                    {displayName}
                  </p>
                  <p className="truncate text-xs font-normal text-[var(--text-muted)]">
                    {displayEmail}
                  </p>
                  <div className="pt-1">
                    <Badge
                      variant={role === 'admin' ? 'high' : 'primary'}
                      className="font-mono text-[10px]"
                    >
                      {roleLabel}
                    </Badge>
                  </div>
                </div>
              </div>
            </DropdownMenuLabel>

            <DropdownMenuSeparator />

            <DropdownMenuGroup>
              <DropdownMenuItem asChild>
                <Link to={role === 'admin' ? '/admin/dashboard' : '/job-seeker/dashboard'}>
                  <LayoutDashboard className="text-[var(--text-muted)]" />
                  <span>Overview</span>
                </Link>
              </DropdownMenuItem>

              {role === 'admin' ? (
                <>
                  <DropdownMenuItem asChild>
                    <Link to="/admin/scam-reports">
                      <Flag className="text-[var(--text-muted)]" />
                      <span>Scam Reports</span>
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link to="/admin/settings">
                      <Settings className="text-[var(--text-muted)]" />
                      <span>Settings</span>
                    </Link>
                  </DropdownMenuItem>
                </>
              ) : (
                <>
                  <DropdownMenuItem asChild>
                    <Link to="/job-seeker/history">
                      <History className="text-[var(--text-muted)]" />
                      <span>Scan History</span>
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link to="/job-seeker/profile">
                      <User className="text-[var(--text-muted)]" />
                      <span>My Profile</span>
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link to="/job-seeker/settings">
                      <Settings className="text-[var(--text-muted)]" />
                      <span>Settings</span>
                    </Link>
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuGroup>

            <DropdownMenuSeparator />

            <DropdownMenuItem
              onSelect={handleLogout}
              className="text-[#E5484D] focus:bg-[#FEF3F2] focus:text-[#D1373C] data-[highlighted]:bg-[#FEF3F2] data-[highlighted]:text-[#D1373C] dark:text-[#FCA5A5] dark:focus:bg-[#E5484D]/15 dark:focus:text-[#FECACA] dark:data-[highlighted]:bg-[#E5484D]/15 dark:data-[highlighted]:text-[#FECACA]"
            >
              <LogOut />
              <span>Sign Out</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
