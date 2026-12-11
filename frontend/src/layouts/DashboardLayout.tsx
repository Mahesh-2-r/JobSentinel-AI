import { useState, type ReactNode } from 'react';
import { Sidebar } from '@/components/layout/Sidebar';
import { DashboardHeader } from '@/components/layout/DashboardHeader';

interface DashboardLayoutProps {
  role?: 'student' | 'admin';
  title: string;
  subtitle?: string;
  children: ReactNode;
}

export function DashboardLayout({
  role = 'student',
  title,
  subtitle,
  children,
}: DashboardLayoutProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen flex bg-[#F6F8FC] text-[#101B36]">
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
