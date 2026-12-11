import { Link, useNavigate } from 'react-router-dom';
import { Flag, LogOut, Menu, ScanSearch } from 'lucide-react';
import { toast } from 'sonner';
import { ThemeToggle } from '@/components/common/ThemeToggle';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/context/AuthContext';

interface DashboardHeaderProps {
  role?: 'job_seeker' | 'admin';
  title: string;
  subtitle?: string;
  onOpenMobileSidebar: () => void;
}

export function DashboardHeader({
  role = 'job_seeker',
  title,
  subtitle,
  onOpenMobileSidebar,
}: DashboardHeaderProps) {
  const { session, signOut } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    navigate('/', { replace: true });
    signOut();
    toast.info('Signed out of your workspace.');
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-[#E2E8F0] bg-white px-4 sm:px-6 lg:px-8">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileSidebar}
          aria-label="Open navigation menu"
          className="lg:hidden rounded-lg border border-[#E2E8F0] bg-white p-2 text-[#111827] hover:bg-[#F1F5F9] transition-transform active:scale-95 cursor-pointer"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="truncate text-base font-bold text-[#111827] sm:text-lg">{title}</h1>
            <Badge
              variant={role === 'admin' ? 'high' : 'primary'}
              className="hidden sm:inline-flex font-mono text-[10px]"
            >
              {role === 'admin' ? 'Admin Console' : 'Job Seeker'}
            </Badge>
          </div>
          {subtitle && (
            <p className="hidden sm:block truncate text-xs text-[#64748B]">{subtitle}</p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2.5 shrink-0">
        <ThemeToggle />
        {role === 'admin' ? (
          <Button asChild variant="primary" size="sm">
            <Link to="/admin/scam-reports">
              <Flag className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Review Reports</span>
              <span className="sm:hidden">Reports</span>
            </Link>
          </Button>
        ) : (
          <Button asChild variant="primary" size="sm">
            <Link to="/job-seeker/scan">
              <ScanSearch className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Quick Scan</span>
              <span className="sm:hidden">Scan</span>
            </Link>
          </Button>
        )}

        <div className="hidden md:flex items-center gap-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-xs">
          <span className="h-2 w-2 rounded-full bg-[#0F766E] dark:bg-[#2DD4BF]" />
          <span className="font-semibold text-[#111827] max-w-[150px] truncate">
            {session.fullName || (role === 'admin' ? 'Admin' : 'Job Seeker')}
          </span>
        </div>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={handleLogout}
          className="text-[#475569] hover:text-[#E5484D]"
        >
          <LogOut className="w-4 h-4" />
          <span className="hidden sm:inline">Logout</span>
        </Button>
      </div>
    </header>
  );
}
