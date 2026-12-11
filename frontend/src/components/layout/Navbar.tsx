import { Suspense, lazy, useCallback, useEffect, useState, type MouseEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { Logo } from '@/components/common/Logo';
import { ThemeToggle } from '@/components/common/ThemeToggle';
import { Button } from '@/components/ui/button';
import type { NavbarItem } from '@/components/layout/NavbarMobileDrawer';
import { cn } from '@/lib/utils';

const NavbarMobileDrawer = lazy(() =>
  import('@/components/layout/NavbarMobileDrawer').then((m) => ({
    default: m.NavbarMobileDrawer,
  }))
);

const LANDING_NAV_LINKS: NavbarItem[] = [
  { id: 'home', label: 'Home', hash: '#home' },
  { id: 'how-it-works', label: 'How It Works', hash: '#how-it-works' },
  { id: 'features', label: 'Features', hash: '#features' },
  { id: 'safety-guide', label: 'Safety Guide', hash: '#safety-guide' },
  { id: 'about', label: 'About', hash: '#about' },
  { id: 'contact', label: 'Contact', hash: '#contact' },
];

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
  );
}

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [drawerLoaded, setDrawerLoaded] = useState(false);
  const [activeSection, setActiveSection] = useState<string>('home');
  const [isStuck, setIsStuck] = useState(false);

  const location = useLocation();
  const navigate = useNavigate();
  const isLanding = location.pathname === '/';

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onScroll = () => {
      setIsStuck(window.scrollY > 8);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!isLanding) {
      setActiveSection('');
      return;
    }

    const sectionIds = LANDING_NAV_LINKS.map((item) => item.id);
    const elements = sectionIds
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);

    if (elements.length === 0) return;

    const visibleRatios = new Map<string, number>();

    const updateActive = () => {
      if (window.scrollY < 72) {
        setActiveSection('home');
        return;
      }

      const docHeight = document.documentElement.scrollHeight;
      if (window.innerHeight + window.scrollY >= docHeight - 28) {
        setActiveSection('contact');
        return;
      }

      let bestId = 'home';
      let bestScore = -1;

      for (const id of sectionIds) {
        const ratio = visibleRatios.get(id) ?? 0;
        if (ratio > bestScore) {
          bestScore = ratio;
          bestId = id;
        }
      }

      if (bestScore > 0) {
        setActiveSection(bestId);
      }
    };

    const observer =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              for (const entry of entries) {
                visibleRatios.set(entry.target.id, entry.isIntersecting ? entry.intersectionRatio : 0);
              }
              updateActive();
            },
            {
              rootMargin: '-18% 0px -48% 0px',
              threshold: [0, 0.15, 0.35, 0.6],
            }
          )
        : null;

    if (observer) {
      elements.forEach((el) => observer.observe(el));
    }

    const onScrollEdge = () => updateActive();
    window.addEventListener('scroll', onScrollEdge, { passive: true });
    updateActive();

    return () => {
      observer?.disconnect();
      window.removeEventListener('scroll', onScrollEdge);
    };
  }, [isLanding]);

  const scrollToSection = useCallback(
    (sectionId: string, fromDrawer = false) => {
      const runScroll = () => {
        const behavior: ScrollBehavior = prefersReducedMotion() ? 'auto' : 'smooth';
        if (sectionId === 'home') {
          window.scrollTo({ top: 0, behavior });
          setActiveSection('home');
          return;
        }
        const target = document.getElementById(sectionId);
        if (target) {
          target.scrollIntoView({ behavior, block: 'start' });
          setActiveSection(sectionId);
        }
      };

      if (!isLanding) {
        navigate(`/${sectionId === 'home' ? '' : `#${sectionId}`}`);
        return;
      }

      if (fromDrawer) {
        window.setTimeout(runScroll, 110);
      } else {
        runScroll();
      }
    },
    [isLanding, navigate]
  );

  const handleToggleMobile = () => {
    setDrawerLoaded(true);
    setMobileOpen((prev) => !prev);
  };

  const handleDesktopNavClick = (e: MouseEvent<HTMLAnchorElement>, item: NavbarItem) => {
    e.preventDefault();
    setMobileOpen(false);
    scrollToSection(item.id, false);
  };

  const handleMobileNavClick = (item: NavbarItem) => {
    setMobileOpen(false);
    scrollToSection(item.id, true);
  };

  return (
    <header className={cn('site-header-sticky w-full', isStuck && 'is-stuck')}>
      <a
        href="#main-content"
        className="visually-hidden fixed top-3 left-4 z-50 rounded-lg bg-[#2563EB] px-4 py-2 text-sm font-semibold text-white shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
      >
        Skip to main content
      </a>

      <div className="site-header-surface w-full border-b border-[var(--border-subtle)] bg-white/95 dark:bg-[#090E1A]/95 backdrop-blur-md transition-[background-color,border-color,box-shadow] duration-200">
        <div className="mx-auto flex h-[var(--navbar-height)] w-[92%] max-w-[1600px] items-center justify-between gap-4 lg:grid lg:grid-cols-[1fr_auto_1fr]">
          {/* Extreme Left: Logo + Company Name */}
          <Link
            to="/"
            onClick={(e) => {
              setMobileOpen(false);
              if (isLanding) {
                e.preventDefault();
                scrollToSection('home', false);
              }
            }}
            className="justify-self-start shrink-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--surface-bg)]"
          >
            <Logo size="md" />
          </Link>

          {/* Center: Exact Navigation Links */}
          <nav
            aria-label="Primary"
            className="hidden lg:flex items-center justify-center gap-0.5 xl:gap-1.5 justify-self-center"
          >
            {LANDING_NAV_LINKS.map((item) => {
              const isActive = isLanding && activeSection === item.id;
              return (
                <a
                  key={item.id}
                  href={`/${item.hash}`}
                  onClick={(e) => handleDesktopNavClick(e, item)}
                  aria-current={isActive ? 'location' : undefined}
                  className={cn(
                    'relative inline-flex items-center rounded-lg px-2.5 xl:px-3.5 py-2 text-sm font-medium whitespace-nowrap transition-[color,background-color] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--surface-bg)]',
                    isActive
                      ? 'nav-link-active bg-[#EFF6FF] text-[#2563EB] font-semibold dark:bg-[#2563EB]/18 dark:text-[#60A5FA]'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--surface-muted)] hover:text-[var(--text-primary)]'
                  )}
                >
                  <span>{item.label}</span>
                  <span
                    aria-hidden="true"
                    className={cn(
                      'pointer-events-none absolute inset-x-3 bottom-1 h-0.5 rounded-full bg-[#2563EB] dark:bg-[#60A5FA] transition-transform duration-200 origin-center',
                      isActive ? 'scale-x-100' : 'scale-x-0'
                    )}
                  />
                </a>
              );
            })}
          </nav>

          {/* Extreme Right: Theme Toggle + Login only */}
          <div className="hidden lg:flex items-center justify-end gap-2.5 justify-self-end shrink-0">
            <ThemeToggle />
            <Button asChild variant="primary" size="md">
              <Link
                to="/login"
                aria-current={location.pathname === '/login' ? 'page' : undefined}
              >
                Login
              </Link>
            </Button>
          </div>

          {/* Mobile Controls (< lg) */}
          <div className="flex items-center gap-2 lg:hidden shrink-0">
            <ThemeToggle />
            <button
              type="button"
              onClick={handleToggleMobile}
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--text-primary)] hover:bg-[var(--surface-muted)] transition-transform active:scale-95 motion-reduce:transform-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
            >
              {mobileOpen ? (
                <X className="w-5 h-5" aria-hidden="true" />
              ) : (
                <Menu className="w-5 h-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </div>

      {drawerLoaded && (
        <Suspense fallback={null}>
          <NavbarMobileDrawer
            open={mobileOpen}
            onOpenChange={setMobileOpen}
            navLinks={LANDING_NAV_LINKS}
            activeSection={isLanding ? activeSection : ''}
            onNavClick={handleMobileNavClick}
          />
        </Suspense>
      )}
    </header>
  );
}
