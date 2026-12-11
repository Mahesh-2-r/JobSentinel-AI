import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cn } from '@/lib/utils';

interface ShimmerButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
  asChild?: boolean;
  variant?: 'primary' | 'navy';
}

export function ShimmerButton({
  children,
  className,
  asChild = false,
  variant = 'primary',
  ...props
}: ShimmerButtonProps) {
  const baseClass = cn(
    'btn-ripple group relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-lg px-6 min-h-11 py-2.5 text-sm font-semibold whitespace-nowrap',
    'transition-[transform,background-color,box-shadow] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 active:scale-[0.97] motion-reduce:transform-none cursor-pointer',
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--emerald)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--surface-bg)]',
    'disabled:pointer-events-none disabled:opacity-50',
    variant === 'navy'
      ? 'bg-[var(--navy)] text-white hover:bg-[var(--navy-elevated)] shadow-[var(--shadow-card)]'
      : 'bg-[var(--emerald)] text-white hover:bg-[var(--emerald-hover)] shadow-[0_4px_12px_rgba(31,122,99,0.22),0_10px_22px_-8px_rgba(31,122,99,0.42)]',
    className
  );

  const shimmerLayer = (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 -translate-x-full bg-linear-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 ease-out group-hover:translate-x-full motion-reduce:hidden"
    />
  );

  if (asChild && React.isValidElement(children)) {
    const child = children as React.ReactElement<{
      children?: React.ReactNode;
      className?: string;
    }>;
    return (
      <Slot className={baseClass} {...props}>
        {React.cloneElement(child, {
          children: (
            <>
              <span className="relative z-10 inline-flex items-center gap-2">
                {child.props.children}
              </span>
              {shimmerLayer}
            </>
          ),
        })}
      </Slot>
    );
  }

  return (
    <button className={baseClass} {...props}>
      <span className="relative z-10 inline-flex items-center gap-2">{children}</span>
      {shimmerLayer}
    </button>
  );
}
