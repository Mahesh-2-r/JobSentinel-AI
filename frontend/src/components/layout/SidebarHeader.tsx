import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { PanelLeftClose, ShieldCheck, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { SidebarTooltip } from './SidebarTooltip';

interface SidebarHeaderProps {
  collapsed: boolean;
  onToggleCollapse?: () => void;
  onCloseMobile?: () => void;
  showCollapseControl?: boolean;
}

export function SidebarHeader({
  collapsed,
  onToggleCollapse,
  onCloseMobile,
  showCollapseControl = true,
}: SidebarHeaderProps) {
  const prefersReducedMotion = useReducedMotion();
  const isCollapsedDesktop = collapsed && showCollapseControl;

  const brandTransition = prefersReducedMotion
    ? { duration: 0 }
    : { duration: 0.2, ease: [0.22, 1, 0.36, 1] as const };

  return (
    <div
      className={cn(
        'flex h-16 shrink-0 items-center overflow-hidden border-b border-white/15',
        isCollapsedDesktop ? 'justify-center px-2' : 'justify-between gap-2 px-4'
      )}
    >
      <div className="flex min-w-0 items-center">
        {isCollapsedDesktop ? (
          <SidebarTooltip label="Expand sidebar" enabled={true} side="right">
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Expand sidebar"
              aria-expanded={false}
              className="btn-ripple group inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-colors duration-150 hover:bg-white/10 active:scale-95 motion-reduce:transform-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#66D1B6] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--navy)] cursor-pointer"
            >
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--emerald)] text-white shadow-[0_2px_10px_rgba(31,122,99,0.4)] transition-[transform,background-color] duration-150 group-hover:scale-105 group-hover:bg-[var(--emerald-hover)] motion-reduce:transform-none">
                <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              </span>
            </button>
          </SidebarTooltip>
        ) : (
          <span
            aria-hidden="true"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--emerald)] text-white shadow-[0_2px_10px_rgba(31,122,99,0.4)]"
          >
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </span>
        )}

        <AnimatePresence initial={false}>
          {!isCollapsedDesktop && (
            <motion.span
              key="brand-name"
              initial={
                prefersReducedMotion
                  ? false
                  : { opacity: 0, width: 0, marginLeft: 0 }
              }
              animate={{ opacity: 1, width: 'auto', marginLeft: 10 }}
              exit={{ opacity: 0, width: 0, marginLeft: 0 }}
              transition={brandTransition}
              className="overflow-hidden whitespace-nowrap font-display text-[15px] font-bold tracking-tight text-white"
            >
              JobSentinel <span className="text-[#66D1B6]">AI</span>
            </motion.span>
          )}
        </AnimatePresence>
      </div>

      {showCollapseControl && !collapsed && (
        <SidebarTooltip label="Collapse sidebar" enabled={true} side="bottom">
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label="Collapse sidebar"
            aria-expanded={true}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-transparent text-[var(--cool-gray)] transition-[background-color,color,border-color,transform] duration-150 hover:border-white/20 hover:bg-white/10 hover:text-white active:scale-95 motion-reduce:transform-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#66D1B6] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--navy)] cursor-pointer"
          >
            <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
          </button>
        </SidebarTooltip>
      )}

      {!showCollapseControl && onCloseMobile && (
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-[var(--cool-gray)] transition-colors duration-150 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#66D1B6] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--navy)] cursor-pointer"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
