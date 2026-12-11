import { Moon, Sun } from 'lucide-react';
import { useTheme } from '@/context/ThemeContext';
import { cn } from '@/lib/utils';

interface ThemeToggleProps {
  className?: string;
  showLabel?: boolean;
  onNavy?: boolean;
}

export function ThemeToggle({ className, showLabel = false, onNavy = false }: ThemeToggleProps) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      aria-pressed={isDark}
      className={cn(
        'btn-ripple inline-flex min-h-11 min-w-11 sm:min-h-10 sm:min-w-10 items-center justify-center gap-2 rounded-lg border px-2.5 py-2 text-xs font-semibold transition-[transform,background-color,border-color,color] duration-200 active:scale-[0.96] motion-reduce:transform-none cursor-pointer focus-visible:outline-none focus-visible:ring-2',
        onNavy
          ? 'border-white/20 bg-white/10 text-white hover:bg-white/18 hover:border-white/35 focus-visible:ring-[#66D1B6] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--navy)]'
          : 'border-[var(--border-strong)] bg-[var(--surface-card)] text-[var(--text-primary)] hover:bg-[var(--surface-muted)] hover:border-[var(--navy)] focus-visible:ring-[var(--emerald)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--surface-bg)]',
        className
      )}
    >
      {isDark ? (
        <Sun className="w-4 h-4 text-[#FBBF24] shrink-0" aria-hidden="true" />
      ) : (
        <Moon
          className={cn('w-4 h-4 shrink-0', onNavy ? 'text-[#66D1B6]' : 'text-[var(--emerald)]')}
          aria-hidden="true"
        />
      )}
      {showLabel && <span>{isDark ? 'Light Mode' : 'Dark Mode'}</span>}
    </button>
  );
}
