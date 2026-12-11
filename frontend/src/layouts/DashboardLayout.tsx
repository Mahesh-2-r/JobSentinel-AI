import { useState, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { DashboardSidebar } from '@/components/layout/DashboardSidebar';
import { DashboardHeader } from '@/components/layout/DashboardHeader';
import { PageTransition } from '@/components/motion/MotionPrimitives';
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

  return (
    <div className="min-h-screen flex bg-[var(--surface-bg)] text-[var(--text-primary)] overflow-x-clip safe-area-inset-bottom">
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
        <main className="flex-1 w-full max-w-7xl mx-auto px-4 py-6 sm:px-6 sm:py-8 lg:px-8 min-w-0">
          <PageTransition key={pathname}>{children}</PageTransition>
        </main>
      </div>
    </div>
  );
}
