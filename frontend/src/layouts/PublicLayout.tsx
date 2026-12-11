import type { ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { PageTransition } from '@/components/motion/MotionPrimitives';

interface PublicLayoutProps {
  children: ReactNode;
}

export function PublicLayout({ children }: PublicLayoutProps) {
  const { pathname } = useLocation();

  return (
    <div className="relative min-h-screen flex flex-col bg-[var(--surface-bg)] text-[var(--text-primary)] overflow-x-clip safe-area-inset-bottom">
      <Navbar />
      <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none safe-area-inset-x">
        <PageTransition key={pathname}>{children}</PageTransition>
      </main>
      <Footer />
    </div>
  );
}
