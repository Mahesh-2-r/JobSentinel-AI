import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  IdCard,
  LogOut,
  Mail,
  Menu,
  Settings,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { toast } from 'sonner';
import { ThemeToggle } from '@/components/common/ThemeToggle';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useAnalysisContext } from '@/context/AnalysisContext';
import { useAuth } from '@/context/AuthContext';
import { cn } from '@/lib/utils';
import type { UserRole } from '@/types/auth.types';

interface DashboardHeaderProps {
  role?: UserRole;
  title: string;
  subtitle?: string;
  onOpenMobileSidebar: () => void;
}

const ROLE_DISPLAY_META: Record<
  UserRole,
  {
    label: string;
    badgeVariant: 'primary' | 'neutral';
    settingsPath: string;
    profilePath?: string;
  }
> = {
  job_seeker: {
    label: 'Job Seeker',
    badgeVariant: 'primary',
    settingsPath: '/job-seeker/settings',
    profilePath: '/job-seeker/profile',
  },
  admin: {
    label: 'Administrator',
    badgeVariant: 'neutral',
    settingsPath: '/admin/settings',
  },
};

function getUserInitials(name: string | null | undefined, role: UserRole): string {
  const trimmed = name?.trim();
  if (!trimmed) {
    return role === 'admin' ? 'AD' : 'JS';
  }
  const parts = trimmed.split(/\s+/).filter(Boolean);
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

interface UserAvatarProps {
  name: string | null | undefined;
  role: UserRole;
  avatarUrl?: string | null;
  size?: 'md' | 'lg';
  className?: string;
}

function UserAvatar({
  name,
  role,
  avatarUrl,
  size = 'md',
  className,
}: UserAvatarProps) {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [avatarUrl]);

  const initials = getUserInitials(name, role);
  const sizeClass =
    size === 'lg' ? 'h-11 w-11 text-sm' : 'h-10 w-10 text-sm';

  return (
    <span
      aria-hidden="true"
      className={cn(
        'relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-[var(--emerald)] font-bold tracking-tight text-white shadow-[0_2px_8px_rgba(31,122,99,0.35)] select-none',
        sizeClass,
        className
      )}
    >
      {avatarUrl && !imgError ? (
        <img
          src={avatarUrl}
          alt=""
          onError={() => setImgError(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        initials
      )}
    </span>
  );
}

export function DashboardHeader({
  role = 'job_seeker',
  title,
  subtitle,
  onOpenMobileSidebar,
}: DashboardHeaderProps) {
  const { session, signOut } = useAuth();
  const { clearPrivateData } = useAnalysisContext();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [accountDialogOpen, setAccountDialogOpen] = useState(false);

  const effectiveRole = session.role ?? role;
  const roleMeta = ROLE_DISPLAY_META[effectiveRole] ?? ROLE_DISPLAY_META.job_seeker;

  const displayName = session.fullName?.trim() || roleMeta.label;
  const displayEmail = session.email?.trim() || 'No email on file';

  const handleOpenAccountDetails = () => {
    setMenuOpen(false);
    window.requestAnimationFrame(() => {
      setAccountDialogOpen(true);
    });
  };

  const handleLogout = () => {
    setMenuOpen(false);
    setAccountDialogOpen(false);
    clearPrivateData();
    navigate('/', { replace: true });
    signOut();
    toast.info('Signed out of your workspace.');
  };

  return (
    <>
      <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-white/15 bg-[var(--navy)]/95 backdrop-blur-md px-4 sm:px-6 lg:px-8 text-white safe-area-inset-top transition-colors duration-200">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileSidebar}
            aria-label="Open navigation menu"
            className="btn-ripple lg:hidden inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-white/20 bg-white/10 text-white hover:bg-white/18 transition-transform active:scale-95 motion-reduce:transform-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#66D1B6] cursor-pointer"
          >
            <Menu className="w-5 h-5" aria-hidden="true" />
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="truncate text-base font-bold text-white sm:text-lg">
                {title}
              </h1>
              <Badge
                variant={roleMeta.badgeVariant}
                className={cn(
                  'hidden sm:inline-flex font-mono text-[10px] shrink-0',
                  effectiveRole === 'admin'
                    ? 'border-white/25 bg-white/12 text-[#F5F7FA]'
                    : 'border-[#66D1B6]/35 bg-[var(--emerald)]/25 text-[#9EE2CE]'
                )}
              >
                {roleMeta.label}
              </Badge>
            </div>
            {subtitle && (
              <p className="hidden sm:block truncate text-xs text-[var(--cool-gray)]">
                {subtitle}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <ThemeToggle onNavy />

          <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label={`Account menu for ${displayName}`}
                className="group relative inline-flex h-11 w-11 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-full transition-transform duration-150 hover:scale-105 active:scale-95 motion-reduce:transform-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#66D1B6] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--navy)] cursor-pointer"
              >
                <UserAvatar
                  name={displayName}
                  role={effectiveRole}
                  avatarUrl={session.avatarUrl}
                  size="md"
                  className="transition-[background-color,box-shadow] duration-150 group-hover:bg-[var(--emerald-hover)] group-hover:shadow-[0_4px_14px_rgba(31,122,99,0.45)]"
                />
              </button>
            </DropdownMenuTrigger>

            <DropdownMenuContent align="end" className="w-72">
              <DropdownMenuLabel className="p-2.5">
                <div className="flex items-center gap-3">
                  <UserAvatar
                    name={displayName}
                    role={effectiveRole}
                    avatarUrl={session.avatarUrl}
                    size="lg"
                  />
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <p className="truncate text-sm font-semibold text-[#111827] dark:text-[#F8FAFC]">
                      {displayName}
                    </p>
                    <p className="truncate text-xs font-normal text-[#64748B] dark:text-[#94A3B8]">
                      {displayEmail}
                    </p>
                    <div className="pt-1">
                      <Badge
                        variant={roleMeta.badgeVariant}
                        className="font-mono text-[10px]"
                      >
                        {roleMeta.label}
                      </Badge>
                    </div>
                  </div>
                </div>
              </DropdownMenuLabel>

              <DropdownMenuSeparator />

              <DropdownMenuGroup className="space-y-0.5 py-0.5">
                <DropdownMenuItem onSelect={handleOpenAccountDetails}>
                  <IdCard className="opacity-75" />
                  <span>Account Details</span>
                </DropdownMenuItem>

                <DropdownMenuItem asChild>
                  <Link to={roleMeta.settingsPath}>
                    <Settings className="opacity-75" />
                    <span>Profile Settings</span>
                  </Link>
                </DropdownMenuItem>
              </DropdownMenuGroup>

              <DropdownMenuSeparator />

              <DropdownMenuItem
                onSelect={handleLogout}
                className="text-[#E5484D] hover:bg-[#FEF3F2] hover:text-[#D1373C] focus:bg-[#FEF3F2] focus:text-[#D1373C] data-[highlighted]:bg-[#FEF3F2] data-[highlighted]:text-[#D1373C] dark:text-[#FCA5A5] dark:hover:bg-[#E5484D]/15 dark:hover:text-[#FECACA] dark:focus:bg-[#E5484D]/15 dark:focus:text-[#FECACA] dark:data-[highlighted]:bg-[#E5484D]/15 dark:data-[highlighted]:text-[#FECACA]"
              >
                <LogOut />
                <span>Sign Out</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      <Dialog open={accountDialogOpen} onOpenChange={setAccountDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-[#111827] dark:text-[#F8FAFC]">
              <UserCheck className="h-5 w-5 text-[var(--emerald)] dark:text-[#66D1B6]" aria-hidden="true" />
              <span>Account Details</span>
            </DialogTitle>
            <DialogDescription>
              Authenticated account details for your current JobSentinel AI session.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-1">
            <div className="flex items-center gap-3.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-3.5">
              <UserAvatar
                name={displayName}
                role={effectiveRole}
                avatarUrl={session.avatarUrl}
                size="lg"
              />
              <div className="min-w-0 flex-1 space-y-1">
                <p className="truncate text-base font-bold text-[var(--text-primary)]">
                  {displayName}
                </p>
                <Badge variant={roleMeta.badgeVariant} className="font-mono text-[10px]">
                  {roleMeta.label}
                </Badge>
              </div>
            </div>

            <dl className="divide-y divide-[var(--border-subtle)] rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] text-sm">
              <div className="flex items-center justify-between gap-3 px-4 py-3">
                <dt className="flex items-center gap-2 text-xs font-medium text-[var(--text-muted)]">
                  <IdCard className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Full Name</span>
                </dt>
                <dd className="truncate font-semibold text-[var(--text-primary)]">
                  {displayName}
                </dd>
              </div>

              <div className="flex items-center justify-between gap-3 px-4 py-3">
                <dt className="flex items-center gap-2 text-xs font-medium text-[var(--text-muted)]">
                  <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Registered Email</span>
                </dt>
                <dd className="truncate font-medium text-[var(--text-primary)]">
                  {displayEmail}
                </dd>
              </div>

              <div className="flex items-center justify-between gap-3 px-4 py-3">
                <dt className="flex items-center gap-2 text-xs font-medium text-[var(--text-muted)]">
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Account Role</span>
                </dt>
                <dd className="font-semibold text-[var(--text-primary)]">
                  {roleMeta.label}
                </dd>
              </div>
            </dl>
          </div>

          <DialogFooter className="gap-2 sm:gap-2">
            {roleMeta.profilePath && (
              <Button asChild variant="secondary" size="sm">
                <Link
                  to={roleMeta.profilePath}
                  onClick={() => setAccountDialogOpen(false)}
                >
                  Open Profile
                </Link>
              </Button>
            )}
            <Button asChild variant="secondary" size="sm">
              <Link
                to={roleMeta.settingsPath}
                onClick={() => setAccountDialogOpen(false)}
              >
                <Settings className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Profile Settings</span>
              </Link>
            </Button>
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={() => setAccountDialogOpen(false)}
            >
              Done
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
