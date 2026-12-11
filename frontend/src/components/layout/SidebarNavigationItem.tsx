import { NavLink } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { SidebarTooltip } from './SidebarTooltip';

export interface SidebarNavItemConfig {
  to: string;
  label: string;
  icon: LucideIcon;
  comingSoon?: boolean;
}

interface SidebarNavigationItemProps {
  item: SidebarNavItemConfig;
  collapsed: boolean;
  layoutScopeId: string;
  onNavigate?: () => void;
}

/**
 * Navigation item shared across role workspaces.
 * Shows icon + animated label when expanded, centered icon + tooltip when collapsed,
 * and a shared active indicator pill powered by Motion.
 */
export function SidebarNavigationItem({
  item,
  collapsed,
  layoutScopeId,
  onNavigate,
}: SidebarNavigationItemProps) {
  const prefersReducedMotion = useReducedMotion();
  const Icon = item.icon;
  const isEndRoute = item.to.endsWith('/dashboard');

  const indicatorTransition = prefersReducedMotion
    ? { duration: 0 }
    : { type: 'spring' as const, stiffness: 420, damping: 34 };

  const labelTransition = prefersReducedMotion
    ? { duration: 0 }
    : { duration: 0.18, ease: [0.22, 1, 0.36, 1] as const };

  return (
    <SidebarTooltip
      label={item.label}
      badgeText={item.comingSoon ? 'Soon' : undefined}
      enabled={collapsed}
    >
      <NavLink
        to={item.to}
        end={isEndRoute}
        onClick={onNavigate}
        aria-label={item.label}
        className={({ isActive }) =>
          cn(
            'group relative flex min-h-11 items-center rounded-lg text-[13.5px] font-medium transition-[background-color,color] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#66D1B6] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--navy)]',
            collapsed ? 'mx-auto w-11 justify-center px-0' : 'w-full justify-between gap-2.5 px-3',
            isActive
              ? 'text-[#FFFFFF]'
              : 'text-white/80 hover:bg-white/10 hover:text-white'
          )
        }
      >
        {({ isActive }) => (
          <>
            {isActive && (
              <motion.span
                layoutId={`sidebar-active-pill-${layoutScopeId}`}
                transition={indicatorTransition}
                aria-hidden="true"
                className="absolute inset-0 rounded-lg bg-[var(--emerald)] shadow-[0_2px_10px_rgba(31,122,99,0.4)]"
              />
            )}

            <span
              className={cn(
                'relative z-10 flex min-w-0 items-center',
                collapsed ? 'justify-center' : 'gap-3'
              )}
            >
              <Icon
                aria-hidden="true"
                className={cn(
                  'h-5 w-5 shrink-0 transition-[transform,color] duration-150 motion-reduce:transform-none',
                  isActive
                    ? 'text-[#FFFFFF]'
                    : 'text-[var(--cool-gray)] group-hover:scale-105 group-hover:text-white'
                )}
              />

              {!collapsed && (
                <motion.span
                  initial={prefersReducedMotion ? false : { opacity: 0, x: -6 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={labelTransition}
                  className="truncate"
                >
                  {item.label}
                </motion.span>
              )}
            </span>

            {!collapsed && item.comingSoon && (
              <span
                className={cn(
                  'relative z-10 shrink-0 rounded px-1.5 py-0.5 text-[10px] font-medium transition-colors duration-150',
                  isActive
                    ? 'bg-white/15 text-white'
                    : 'border border-white/15 bg-white/10 text-[var(--cool-gray)]'
                )}
              >
                Soon
              </span>
            )}
          </>
        )}
      </NavLink>
    </SidebarTooltip>
  );
}

