import { Suspense, lazy, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { Logo } from '@/components/common/Logo';
import { ThemeToggle } from '@/components/common/ThemeToggle';
import { Button } from '@/components/ui/button';
import type { NavbarItem } from '@/components/layout/NavbarMobileDrawer';

const NavbarMobileDrawer = lazy(() =>
  import('@/components/layout/NavbarMobileDrawer').then((m) => ({
    default: m.NavbarMobileDrawer,
  }))
);

const NAV_LINKS: NavbarItem[] = [
  { label: 'Home', hash: '#home' },
  { label: 'About', hash: '#about' },
  { label: 'How It Works', hash: '#how-it-works' },
  { label: 'Features', hash: '#features' },
  { label: 'Safety Guide', hash: '#safety-guide' },
  { label: 'Contact', to: '/contact' },
];

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [drawerLoaded, setDrawerLoaded] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const handleToggleMobile = () => {
    setDrawerLoaded(true);
    setMobileOpen((prev) => !prev);
  };

  const handleNavClick = (item: NavbarItem) => {
    setMobileOpen(false);
    if (item.to) {
      navigate(item.to);
      return;
    }

    if (item.hash) {
      if (location.pathname !== '/') {
        navigate(`/${item.hash}`);
        return;
      }
      const id = item.hash.replace('#', '');
      const target = document.getElementById(id);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-[#E2E8F0] bg-white">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          to="/"
          onClick={() => setMobileOpen(false)}
          className="shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315EF5] rounded-lg"
        >
          <Logo size="md" />
        </Link>

        {/* Center Navigation */}
        <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-1">
          {NAV_LINKS.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => handleNavClick(item)}
              className="rounded-lg px-3 py-2 text-sm font-medium text-[#475569] transition-colors hover:bg-[#F1F5F9] hover:text-[#101B36] cursor-pointer"
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* Right Auth Actions */}
        <div className="hidden lg:flex items-center gap-2.5 shrink-0">
          <ThemeToggle />
          <Button asChild variant="secondary" size="md">
            <Link to="/login">Login</Link>
          </Button>
          <Button asChild variant="primary" size="md">
            <Link to="/register">Get Started</Link>
          </Button>
        </div>

        {/* Mobile Actions & Menu Trigger */}
        <div className="flex items-center gap-2 lg:hidden">
          <ThemeToggle />
          <button
            type="button"
            onClick={handleToggleMobile}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="inline-flex items-center justify-center rounded-lg border border-[#E2E8F0] bg-white p-2 text-[#101B36] hover:bg-[#F1F5F9] transition-transform active:scale-95 cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {drawerLoaded && (
        <Suspense fallback={null}>
          <NavbarMobileDrawer
            open={mobileOpen}
            onOpenChange={setMobileOpen}
            navLinks={NAV_LINKS}
            onNavClick={handleNavClick}
          />
        </Suspense>
      )}
    </header>
  );
}
