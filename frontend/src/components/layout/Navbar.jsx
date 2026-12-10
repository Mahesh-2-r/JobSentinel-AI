import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowUpRight, Menu } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Logo } from '@/components/common/Logo';
import { ThemeToggle } from '@/components/common/ThemeToggle';
import { MagneticButton } from '@/components/motion/MagneticButton';

const NAV_LINKS = [
  { label: 'Home', href: '/#top', id: 'top' },
  { label: 'Capabilities', href: '/#features', id: 'features' },
  { label: 'How It Works', href: '/#how-it-works', id: 'how-it-works' },
  { label: 'FAQ', href: '/#faq', id: 'faq' },
];

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [activeNav, setActiveNav] = useState('top');
  const location = useLocation();
  const isLanding = location.pathname === '/';

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleAnchorClick = (e, link) => {
    setMobileOpen(false);
    setActiveNav(link.id);
    if (isLanding && link.href.startsWith('/#')) {
      e.preventDefault();
      if (link.id === 'top') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      const el = document.getElementById(link.id);
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <header
      className={`sticky top-0 z-40 w-full transition-colors duration-200 ${
        scrolled
          ? 'border-b border-border bg-background/92 backdrop-blur-xl'
          : 'border-b border-transparent bg-background/65 backdrop-blur-md'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 h-16 flex items-center justify-between gap-6">
        <Link to="/" className="shrink-0 focus:outline-none">
          <Logo size="md" />
        </Link>

        {/* Animated Futuristic Navigation */}
        <nav className="hidden md:flex items-center gap-1 p-1 rounded-lg bg-card border border-border">
          {NAV_LINKS.map((link) => {
            const isActive = activeNav === link.id;
            return (
              <a
                key={link.label}
                href={link.href}
                onClick={(e) => handleAnchorClick(e, link)}
                className={`relative px-3.5 py-1.5 rounded-md text-xs font-medium tracking-wide transition-colors ${
                  isActive ? 'text-[var(--brand-primary-ink)]' : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="navbar-active-indicator"
                    transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                    className="absolute inset-0 rounded-md bg-[var(--brand-primary)]"
                  />
                )}
                <span className="relative z-10">{link.label}</span>
              </a>
            );
          })}
        </nav>

        {/* Desktop Actions */}
        <div className="hidden md:flex items-center gap-3">
          <ThemeToggle showLabel />
          <Link
            to="/login"
            className="text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            Sign In
          </Link>
          <MagneticButton>
            <Button
              asChild
              size="sm"
              className="rounded-md bg-[var(--cta-bg)] hover:bg-[var(--cta-hover)] text-[var(--cta-text)] font-semibold px-4 h-9"
            >
              <Link to="/dashboard">
                Open Console
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </Button>
          </MagneticButton>
        </div>

        {/* Mobile Sheet Drawer */}
        <div className="md:hidden flex items-center gap-2">
          <ThemeToggle />
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Toggle navigation menu"
                className="text-muted-foreground hover:text-foreground hover:bg-secondary"
              >
                <Menu className="w-5 h-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-72 p-6 bg-background border-border text-foreground">
              <SheetHeader className="text-left pb-4 border-b border-border">
                <SheetTitle>
                  <Logo size="sm" />
                </SheetTitle>
              </SheetHeader>
              <div className="flex flex-col space-y-1.5 mt-5">
                {NAV_LINKS.map((link) => (
                  <a
                    key={link.label}
                    href={link.href}
                    onClick={(e) => handleAnchorClick(e, link)}
                    className="px-3 py-2.5 rounded-md text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-secondary"
                  >
                    {link.label}
                  </a>
                ))}
              </div>
              <div className="mt-6 pt-5 border-t border-border flex flex-col gap-2.5">
                <Button
                  asChild
                  variant="outline"
                  className="w-full rounded-md border-[var(--border-strong)] bg-transparent text-foreground"
                >
                  <Link to="/login" onClick={() => setMobileOpen(false)}>
                    Sign In
                  </Link>
                </Button>
                <Button
                  asChild
                  className="w-full rounded-md bg-[var(--cta-bg)] hover:bg-[var(--cta-hover)] text-[var(--cta-text)] font-semibold"
                >
                  <Link to="/dashboard" onClick={() => setMobileOpen(false)}>
                    Open Console
                    <ArrowUpRight className="w-4 h-4" />
                  </Link>
                </Button>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
