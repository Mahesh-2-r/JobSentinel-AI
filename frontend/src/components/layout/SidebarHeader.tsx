import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { PanelLeftClose, ShieldCheck, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { SidebarTooltip } from './SidebarTooltip';

interface SidebarHeaderProps {
  collapsed: boolean;
  onToggleCollapse?: () => void;
  showCollapseControl?: boolean;
  onCloseMobile?: () => void;
}

/**
 * Shared top branding and collapse/expand header for JobSentinel AI sidebars.
 * - Expanded: renders brand logo + company name and a dedicated right-side collapse button.
 * - Collapsed: removes the separate toggle button and turns the centered logo itself into the expand control.
 */
export function SidebarHeader({
  collapsed,
  onToggleCollapse,
  showCollapseControl = true,
  onCloseMobile,
}: SidebarHeaderProps) {
  const prefersReducedMotion = useReducedMotion();
  const isCollapsedDesktop = collapsed && showCollapseControl;

  const brandTransition = prefersReducedMotion
    ? { duration: 0 }
    : { duration: 0.2, ease: [0.22, 1, 0.36, 1] as const };

  return (
    <div
      className={cn(
        'flex h-16 shrink-0 items-center overflow-hidden border-b border-[#293548]',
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
              className="group inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors duration-150 hover:bg-[#1F2937]/70 active:scale-95 motion-reduce:transform-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#60A5FA] focus-visible:ring-offset-2 focus-visible:ring-offset-[#111827] cursor-pointer"
            >
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#2563EB] text-white shadow-[0_2px_10px_rgba(37,99,235,0.35)] transition-[transform,background-color] duration-150 group-hover:scale-105 group-hover:bg-[#1D4ED8] motion-reduce:transform-none">
                <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              </span>
            </button>
          </SidebarTooltip>
        ) : (
          <span
            aria-hidden="true"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#2563EB] text-white shadow-[0_2px_10px_rgba(37,99,235,0.35)]"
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
              className="overflow-hidden whitespace-nowrap font-display text-[15px] font-bold tracking-tight text-[#F8FAFC]"
            >
              JobSentinel <span className="text-[#60A5FA]">AI</span>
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
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-transparent text-[#94A3B8] transition-[background-color,color,border-color,transform] duration-150 hover:border-[#293548] hover:bg-[#1F2937] hover:text-[#F8FAFC] active:scale-95 motion-reduce:transform-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#60A5FA] focus-visible:ring-offset-2 focus-visible:ring-offset-[#111827] cursor-pointer"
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
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#94A3B8] transition-colors duration-150 hover:bg-[#1F2937] hover:text-[#F8FAFC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#60A5FA] focus-visible:ring-offset-2 focus-visible:ring-offset-[#111827] cursor-pointer"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
