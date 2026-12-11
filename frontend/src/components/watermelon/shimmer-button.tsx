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
    'group relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-lg px-6 min-h-11 py-2.5 text-sm font-semibold whitespace-nowrap',
    'transition-[transform,background-color,box-shadow] duration-150 ease-out hover:-translate-y-0.5 active:scale-[0.97] motion-reduce:transform-none cursor-pointer',
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--surface-bg)]',
    'disabled:pointer-events-none disabled:opacity-50',
    variant === 'navy'
      ? 'bg-[#111827] text-white hover:bg-[#1F2937] dark:bg-[#1E293B] dark:hover:bg-[#334155]'
      : 'bg-[#2563EB] text-white hover:bg-[#1D4ED8] shadow-[0_8px_20px_-6px_rgba(37,99,235,0.45)]',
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
