import * as React from 'react';
import { DropdownMenu as DropdownMenuPrimitive } from 'radix-ui';
import { AnimatePresence, motion, useReducedMotion, type HTMLMotionProps } from 'motion/react';
import { cn } from '@/lib/utils';

interface DropdownMenuContextValue {
  isOpen: boolean;
}

const DropdownMenuContext = React.createContext<DropdownMenuContextValue>({
  isOpen: false,
});

function DropdownMenu({
  open,
  defaultOpen = false,
  onOpenChange,
  ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.Root>) {
  const [internalOpen, setInternalOpen] = React.useState(defaultOpen);
  const isOpen = open !== undefined ? open : internalOpen;

  const handleOpenChange = React.useCallback(
    (next: boolean) => {
      if (open === undefined) {
        setInternalOpen(next);
      }
      onOpenChange?.(next);
    },
    [open, onOpenChange]
  );

  return (
    <DropdownMenuContext.Provider value={{ isOpen }}>
      <DropdownMenuPrimitive.Root
        open={isOpen}
        onOpenChange={handleOpenChange}
        {...props}
      />
    </DropdownMenuContext.Provider>
  );
}

const DropdownMenuTrigger = DropdownMenuPrimitive.Trigger;
const DropdownMenuGroup = DropdownMenuPrimitive.Group;
const DropdownMenuPortal = DropdownMenuPrimitive.Portal;

type DropdownMenuContentProps = Omit<
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Content>,
  'forceMount' | 'asChild'
> &
  HTMLMotionProps<'div'>;

const DropdownMenuContent = React.forwardRef<HTMLDivElement, DropdownMenuContentProps>(
  (
    {
      className,
      children,
      sideOffset = 8,
      collisionPadding = 12,
      align = 'end',
      side,
      alignOffset,
      avoidCollisions,
      collisionBoundary,
      sticky,
      hideWhenDetached,
      onCloseAutoFocus,
      onEscapeKeyDown,
      onPointerDownOutside,
      onFocusOutside,
      onInteractOutside,
      loop,
      ...motionProps
    },
    ref
  ) => {
    const { isOpen } = React.useContext(DropdownMenuContext);
    const prefersReducedMotion = useReducedMotion();

    const transition = prefersReducedMotion
      ? { duration: 0 }
      : { duration: 0.16, ease: [0.22, 1, 0.36, 1] as const };

    return (
      <AnimatePresence>
        {isOpen && (
          <DropdownMenuPrimitive.Portal forceMount>
            <DropdownMenuPrimitive.Content
              asChild
              forceMount
              side={side}
              sideOffset={sideOffset}
              align={align}
              alignOffset={alignOffset}
              avoidCollisions={avoidCollisions}
              collisionBoundary={collisionBoundary}
              collisionPadding={collisionPadding}
              sticky={sticky}
              hideWhenDetached={hideWhenDetached}
              onCloseAutoFocus={onCloseAutoFocus}
              onEscapeKeyDown={onEscapeKeyDown}
              onPointerDownOutside={onPointerDownOutside}
              onFocusOutside={onFocusOutside}
              onInteractOutside={onInteractOutside}
              loop={loop}
            >
              <motion.div
                ref={ref}
                key="dropdown-menu-content"
                initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.96, y: -6 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: -4 }}
                transition={transition}
                className={cn(
                  'z-50 min-w-[14rem] max-w-[calc(100vw-1.5rem)] overflow-hidden rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-1.5 text-[#111827] shadow-[0_12px_32px_-8px_rgba(17,24,39,0.12),0_4px_12px_-4px_rgba(17,24,39,0.06)] dark:border-[#1E293B] dark:bg-[#111C33] dark:text-[#F8FAFC] dark:shadow-[0_16px_38px_-8px_rgba(0,0,0,0.62)] outline-none origin-top-right',
                  className
                )}
                {...motionProps}
              >
                {children}
              </motion.div>
            </DropdownMenuPrimitive.Content>
          </DropdownMenuPrimitive.Portal>
        )}
      </AnimatePresence>
    );
  }
);
DropdownMenuContent.displayName = DropdownMenuPrimitive.Content.displayName;

const DropdownMenuItem = React.forwardRef<
  React.ComponentRef<typeof DropdownMenuPrimitive.Item>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Item> & {
    inset?: boolean;
  }
>(({ className, inset, ...props }, ref) => (
  <DropdownMenuPrimitive.Item
    ref={ref}
    className={cn(
      'relative flex cursor-pointer select-none items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium text-[#111827] dark:text-[#F8FAFC] outline-none transition-colors duration-150 hover:bg-[#EFF6FF] hover:text-[#2563EB] focus:bg-[#EFF6FF] focus:text-[#2563EB] data-[highlighted]:bg-[#EFF6FF] data-[highlighted]:text-[#2563EB] dark:hover:bg-[#2563EB]/15 dark:hover:text-[#60A5FA] dark:focus:bg-[#2563EB]/15 dark:focus:text-[#60A5FA] dark:data-[highlighted]:bg-[#2563EB]/15 dark:data-[highlighted]:text-[#60A5FA] data-[disabled]:pointer-events-none data-[disabled]:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0',
      inset && 'pl-8',
      className
    )}
    {...props}
  />
));
DropdownMenuItem.displayName = DropdownMenuPrimitive.Item.displayName;

const DropdownMenuLabel = React.forwardRef<
  React.ComponentRef<typeof DropdownMenuPrimitive.Label>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Label> & {
    inset?: boolean;
  }
>(({ className, inset, ...props }, ref) => (
  <DropdownMenuPrimitive.Label
    ref={ref}
    className={cn(
      'px-2.5 py-1.5 text-xs font-semibold text-[#64748B] dark:text-[#94A3B8]',
      inset && 'pl-8',
      className
    )}
    {...props}
  />
));
DropdownMenuLabel.displayName = DropdownMenuPrimitive.Label.displayName;

const DropdownMenuSeparator = React.forwardRef<
  React.ComponentRef<typeof DropdownMenuPrimitive.Separator>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Separator>
>(({ className, ...props }, ref) => (
  <DropdownMenuPrimitive.Separator
    ref={ref}
    className={cn('-mx-1 my-1.5 h-px bg-[#E2E8F0] dark:bg-[#1E293B]', className)}
    {...props}
  />
));
DropdownMenuSeparator.displayName = DropdownMenuPrimitive.Separator.displayName;

export {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuGroup,
  DropdownMenuPortal,
};
