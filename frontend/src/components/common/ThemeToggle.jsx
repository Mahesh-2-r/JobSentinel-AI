import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Moon, Sun } from 'lucide-react';
import { useApp } from '@/app/providers/AppProvider';

/**
 * Interactive segmented Light / Dark pill switcher with shared-element spring indicator.
 */
export function ThemeToggle({ showLabel = false, className = '' }) {
  const { resolvedTheme, setThemePreference } = useApp();
  const prefersReduced = useReducedMotion();
  const isDark = resolvedTheme === 'dark';

  return (
    <div
      role="group"
      aria-label="Theme mode switcher"
      className={`inline-flex items-center p-0.5 rounded-lg border border-border bg-secondary ${className}`}
    >
      {[
        { id: 'light', label: 'Light', icon: Sun },
        { id: 'dark', label: 'Dark', icon: Moon },
      ].map((opt) => {
        const Icon = opt.icon;
        const active = resolvedTheme === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            onClick={() => setThemePreference(opt.id)}
            aria-label={`Switch to ${opt.id} theme`}
            aria-pressed={active}
            title={`Switch to ${opt.id} theme`}
            className={`relative inline-flex items-center gap-1.5 ${
              showLabel ? 'px-2.5 py-1' : 'px-2 py-1'
            } rounded-md text-xs font-medium transition-colors ${
              active ? 'text-foreground' : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            {active && (
              <motion.span
                layoutId="global-theme-pill"
                transition={
                  prefersReduced
                    ? { duration: 0.1 }
                    : { type: 'spring', stiffness: 420, damping: 32 }
                }
                className="absolute inset-0 rounded-md bg-card border border-[var(--border-strong)] shadow-xs z-0"
              />
            )}
            <Icon
              className={`relative z-10 w-3.5 h-3.5 transition-transform duration-200 ${
                active
                  ? isDark
                    ? 'text-[var(--brand-champagne)]'
                    : 'text-[var(--brand-primary)]'
                  : ''
              }`}
            />
            {showLabel && <span className="relative z-10">{opt.label}</span>}
          </button>
        );
      })}
    </div>
  );
}
