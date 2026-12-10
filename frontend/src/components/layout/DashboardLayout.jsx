import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { AnimatePresence, LayoutGroup } from 'motion/react';
import { Sidebar } from './Sidebar';
import { DashboardHeader } from './DashboardHeader';
import { CursorSpotlightBackground } from '@/components/motion/CursorSpotlightBackground';
import { PageTransition } from '@/components/motion/PageTransition';

const WorkspaceShellContext = createContext(null);

/**
 * Persistent authenticated workspace shell.
 * Keeps Sidebar (with its spring active indicator) + Header anchored across protected route switches
 * while smoothly transitioning route content and shared layout elements inside <main>.
 */
export function WorkspaceShell() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [headerMeta, setHeaderMetaState] = useState({ title: '', subtitle: '' });
  const { pathname } = useLocation();

  const updateHeaderMeta = useCallback((nextTitle = '', nextSubtitle = '') => {
    setHeaderMetaState((prev) =>
      prev.title === nextTitle && prev.subtitle === nextSubtitle
        ? prev
        : { title: nextTitle, subtitle: nextSubtitle }
    );
  }, []);

  const ctxValue = useMemo(() => ({ updateHeaderMeta }), [updateHeaderMeta]);

  return (
    <WorkspaceShellContext.Provider value={ctxValue}>
      <div className="min-h-screen flex bg-background text-foreground relative theme-transition">
        <CursorSpotlightBackground showGrid={false} />
        <Sidebar mobileOpen={mobileOpen} onCloseMobile={() => setMobileOpen(false)} />
        <div className="flex-1 flex flex-col min-w-0 relative z-10">
          <DashboardHeader
            title={headerMeta.title}
            subtitle={headerMeta.subtitle}
            onOpenMobileSidebar={() => setMobileOpen(true)}
          />
          <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
            <LayoutGroup id="scamshield-workspace">
              <AnimatePresence mode="wait" initial={false}>
                <PageTransition key={pathname}>
                  <Outlet />
                </PageTransition>
              </AnimatePresence>
            </LayoutGroup>
          </main>
        </div>
      </div>
    </WorkspaceShellContext.Provider>
  );
}

/**
 * Page-level wrapper consumed by every protected page.
 * Inside WorkspaceShell it syncs header metadata without remounting Sidebar/Header;
 * outside WorkspaceShell it falls back cleanly to a standalone layout.
 */
export function DashboardLayout({ title, subtitle, children }) {
  const shell = useContext(WorkspaceShellContext);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => {
    shell?.updateHeaderMeta(title || '', subtitle || '');
  }, [shell, title, subtitle]);

  if (shell) {
    return <>{children}</>;
  }

  return (
    <div className="min-h-screen flex bg-background text-foreground relative theme-transition">
      <CursorSpotlightBackground showGrid={false} />
      <Sidebar mobileOpen={mobileOpen} onCloseMobile={() => setMobileOpen(false)} />
      <div className="flex-1 flex flex-col min-w-0 relative z-10">
        <DashboardHeader
          title={title}
          subtitle={subtitle}
          onOpenMobileSidebar={() => setMobileOpen(true)}
        />
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <AnimatePresence mode="wait" initial={false}>
            <PageTransition key={pathname}>{children}</PageTransition>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
