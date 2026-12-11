import type { ReactNode } from 'react';
import { Tooltip as TooltipPrimitive } from 'radix-ui';
import { cn } from '@/lib/utils';

interface SidebarTooltipProviderProps {
  children: ReactNode;
}

export function SidebarTooltipProvider({ children }: SidebarTooltipProviderProps) {
  return (
    <TooltipPrimitive.Provider delayDuration={150} skipDelayDuration={80}>
      {children}
    </TooltipPrimitive.Provider>
  );
}

interface SidebarTooltipProps {
  label: string;
  badgeText?: string;
  enabled: boolean;
  side?: 'right' | 'top' | 'bottom' | 'left';
  children: ReactNode;
}

/**
 * Accessible hover and keyboard-focus tooltip shown for collapsed sidebar controls.
 * Passes children through directly when disabled (expanded desktop or mobile drawer).
 */
export function SidebarTooltip({
  label,
  badgeText,
  enabled,
  side = 'right',
  children,
}: SidebarTooltipProps) {
  if (!enabled) {
    return <>{children}</>;
  }

  return (
    <TooltipPrimitive.Root>
      <TooltipPrimitive.Trigger asChild>{children}</TooltipPrimitive.Trigger>
      <TooltipPrimitive.Portal>
        <TooltipPrimitive.Content
          side={side}
          sideOffset={12}
          collisionPadding={12}
          className={cn(
            'z-50 inline-flex items-center gap-2 rounded-lg border border-white/15 bg-[var(--navy-elevated)] px-3 py-1.5 text-xs font-semibold text-white shadow-[0_10px_28px_-6px_rgba(0,0,0,0.55)] select-none'
          )}
        >
          <span>{label}</span>
          {badgeText && (
            <span className="rounded bg-[var(--navy)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--cool-gray)] border border-white/15">
              {badgeText}
            </span>
          )}
          <TooltipPrimitive.Arrow className="fill-[var(--navy-elevated)]" width={10} height={5} />
        </TooltipPrimitive.Content>
      </TooltipPrimitive.Portal>
    </TooltipPrimitive.Root>
  );
}

