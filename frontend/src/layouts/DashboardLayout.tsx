import { useState, type ReactNode } from 'react';
import { DashboardSidebar } from '@/components/layout/DashboardSidebar';
import { DashboardHeader } from '@/components/layout/DashboardHeader';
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
    <div className="min-h-screen flex bg-[#F8FAFC] text-[#111827] dark:bg-[#090E1A] dark:text-[#F8FAFC]">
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
        <main className="flex-1 p-4 sm:p-6 lg:p-8 mx-auto w-full max-w-7xl min-w-0">
          {children}
        </main>
      </div>
    </div>
  );
}
