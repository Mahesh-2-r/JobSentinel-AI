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

export interface NavbarItem {
  label: string;
  hash?: string;
  to?: string;
}

interface NavbarMobileDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  navLinks: NavbarItem[];
  onNavClick: (item: NavbarItem) => void;
}

export function NavbarMobileDrawer({
  open,
  onOpenChange,
  navLinks,
  onNavClick,
}: NavbarMobileDrawerProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        showCloseButton={false}
        className="w-[300px] sm:w-[340px] border-l border-[#E2E8F0] bg-white p-0 gap-0 lg:hidden"
      >
        <SheetTitle className="sr-only">Mobile Navigation</SheetTitle>
        <SheetDescription className="sr-only">
          Navigate to JobSentinel AI sections and authentication pages.
        </SheetDescription>

        <div className="flex h-16 items-center justify-between border-b border-[#E2E8F0] px-4">
          <Link to="/" onClick={() => onOpenChange(false)}>
            <Logo size="sm" />
          </Link>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            aria-label="Close navigation menu"
            className="rounded-lg border border-[#E2E8F0] p-1.5 text-[#475569] hover:bg-[#F1F5F9] hover:text-[#101B36] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav aria-label="Mobile navigation" className="flex-1 overflow-y-auto px-4 py-4 space-y-1">
          {navLinks.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => onNavClick(item)}
              className="block w-full rounded-lg px-3 py-2.5 text-left text-sm font-medium text-[#101B36] hover:bg-[#F1F5F9] transition-colors cursor-pointer"
            >
              {item.label}
            </button>
          ))}

          <div className="pt-3 mt-3 border-t border-[#E2E8F0] space-y-2.5">
            <ThemeToggle showLabel className="w-full" />
            <Button asChild variant="outline" className="w-full">
              <Link to="/scan" onClick={() => onOpenChange(false)}>
                Public Job Scanner
              </Link>
            </Button>
            <div className="grid grid-cols-2 gap-2.5">
              <Button asChild variant="secondary" className="w-full">
                <Link to="/login" onClick={() => onOpenChange(false)}>
                  Login
                </Link>
              </Button>
              <Button asChild variant="primary" className="w-full">
                <Link to="/register" onClick={() => onOpenChange(false)}>
                  Get Started
                </Link>
              </Button>
            </div>
          </div>
        </nav>
      </SheetContent>
    </Sheet>
  );
}
