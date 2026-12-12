import { useEffect, useState, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { DashboardSidebar } from '@/components/layout/DashboardSidebar';
import { DashboardHeader } from '@/components/layout/DashboardHeader';
import { AmbientSpotlight, PageTransition } from '@/components/motion/MotionPrimitives';
import { cn } from '@/lib/utils';
import type { UserRole } from '@/types/auth.types';

const SIDEBAR_STORAGE_KEY = 'jobsentinel_sidebar_collapsed_v1';

function readInitialCollapsed(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

interface DashboardLayoutProps {
  role?: UserRole;
  title: string;
  subtitle?: string;
  children: ReactNode;
}

export function DashboardLayout({
  role = 'job_seeker',
  title,
  subtitle,
  children,
}: DashboardLayoutProps) {
  const { pathname } = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState<boolean>(readInitialCollapsed);
  const isAdmin = role === 'admin';

  // Sync admin theme class to <html> so portaled modals, sheets, and dropdowns
  // inherit the active Admin Light/Dark wine-red palette consistently.
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    if (isAdmin) {
      root.classList.add('admin-command-theme');
      return () => {
        root.classList.remove('admin-command-theme');
      };
    }
    root.classList.remove('admin-command-theme');
    return undefined;
  }, [isAdmin]);

  const handleToggleCollapse = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next));
      } catch {
        // Ignore storage errors in private browsing or restricted contexts.
      }
      return next;
    });
  };

  const mainShell = (
    <main
      className={cn(
        'flex-1 w-full mx-auto px-4 py-5 sm:px-6 sm:py-7 lg:px-8 min-w-0',
        isAdmin ? 'max-w-[1440px]' : 'max-w-7xl'
      )}
    >
      <PageTransition key={pathname}>{children}</PageTransition>
    </main>
  );

  return (
    <div
      className={cn(
        'min-h-screen flex bg-[var(--surface-bg)] text-[var(--text-primary)] overflow-x-clip safe-area-inset-bottom transition-colors duration-300',
        isAdmin && 'admin-command-theme admin-command-grid'
      )}
    >
      <DashboardSidebar
        role={role}
        collapsed={collapsed}
        onToggleCollapse={handleToggleCollapse}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <DashboardHeader
          role={role}
          title={title}
          subtitle={subtitle}
          onOpenMobileSidebar={() => setMobileOpen(true)}
        />
        {isAdmin ? (
          <AmbientSpotlight className="flex-1 flex flex-col" size={560} intensity="subtle">
            {mainShell}
          </AmbientSpotlight>
        ) : (
          mainShell
        )}
      </div>
    </div>
  );
}
