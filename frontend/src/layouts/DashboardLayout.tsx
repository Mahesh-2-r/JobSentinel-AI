import { useState, type ReactNode } from 'react';
import { Sidebar } from '@/components/layout/Sidebar';
import { DashboardHeader } from '@/components/layout/DashboardHeader';

interface DashboardLayoutProps {
  role?: 'job_seeker' | 'admin';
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

  return (
    <div className="min-h-screen flex bg-[#F8FAFC] text-[#111827] dark:bg-[#090E1A] dark:text-[#F8FAFC]">
      <Sidebar
        role={role}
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
        <main className="flex-1 p-4 sm:p-6 lg:p-8 mx-auto w-full max-w-7xl">
          {children}
        </main>
      </div>
    </div>
  );
}
