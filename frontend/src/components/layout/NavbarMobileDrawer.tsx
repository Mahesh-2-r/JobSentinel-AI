import { Link } from 'react-router-dom';
import { X } from 'lucide-react';
import { Logo } from '@/components/common/Logo';
import { ThemeToggle } from '@/components/common/ThemeToggle';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from '@/components/ui/sheet';
import { cn } from '@/lib/utils';

export interface NavbarItem {
  id: string;
  label: string;
  hash: string;
}

interface NavbarMobileDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  navLinks: NavbarItem[];
  activeSection: string;
  onNavClick: (item: NavbarItem) => void;
}

export function NavbarMobileDrawer({
  open,
  onOpenChange,
  navLinks,
  activeSection,
  onNavClick,
}: NavbarMobileDrawerProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        showCloseButton={false}
        className="w-[min(86vw,340px)] max-w-full border-l border-white/15 bg-[var(--navy)] text-white p-0 gap-0 lg:hidden safe-area-inset-top safe-area-inset-bottom"
      >
        <SheetTitle className="sr-only">Mobile Menu</SheetTitle>
        <SheetDescription className="sr-only">
          Navigate to JobSentinel AI sections, switch theme, or open login.
        </SheetDescription>

        <div className="flex h-[var(--navbar-height)] items-center justify-between border-b border-white/15 px-5">
          <Link to="/" onClick={() => onOpenChange(false)}>
            <Logo size="sm" inverted />
          </Link>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            aria-label="Close navigation menu"
            className="btn-ripple inline-flex h-11 w-11 items-center justify-center rounded-lg border border-white/20 text-[var(--cool-gray)] hover:bg-white/10 hover:text-white cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#66D1B6]"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <nav aria-label="Mobile" className="flex-1 overflow-y-auto px-4 py-5 space-y-1.5">
          {navLinks.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <a
                key={item.id}
                href={`/${item.hash}`}
                onClick={(e) => {
                  e.preventDefault();
                  onNavClick(item);
                }}
                aria-current={isActive ? 'location' : undefined}
                className={cn(
                  'flex min-h-11 items-center justify-between rounded-lg px-3.5 py-3 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-[var(--emerald)] text-white font-semibold shadow-[0_2px_10px_rgba(31,122,99,0.35)]'
                    : 'text-white/85 hover:bg-white/10 hover:text-white'
                )}
              >
                <span>{item.label}</span>
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="h-2 w-2 rounded-full bg-white"
                  />
                )}
              </a>
            );
          })}

          <div className="pt-4 mt-4 border-t border-white/15 space-y-3">
            <ThemeToggle onNavy showLabel className="w-full justify-center" />
            <Button asChild variant="primary" size="lg" className="w-full">
              <Link to="/login" onClick={() => onOpenChange(false)}>
                Login
              </Link>
            </Button>
          </div>
        </nav>
      </SheetContent>
    </Sheet>
  );
}
