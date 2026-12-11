import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-semibold transition-[transform,background-color,border-color,color,opacity] duration-150 ease-out hover:-translate-y-0.5 active:scale-[0.97] motion-reduce:transform-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--surface-bg)] disabled:pointer-events-none disabled:opacity-50 disabled:hover:translate-y-0 cursor-pointer',
  {
    variants: {
      variant: {
        primary:
          'bg-[#2563EB] text-white hover:bg-[#1D4ED8] dark:bg-[#2563EB] dark:hover:bg-[#3B82F6] shadow-xs',
        navy:
          'bg-[#111827] text-white hover:bg-[#1F2937] dark:bg-[#1E293B] dark:hover:bg-[#334155]',
        secondary:
          'bg-[var(--surface-card)] text-[var(--text-primary)] border border-[var(--border-strong)] hover:bg-[var(--surface-alt)] hover:border-[#94A3B8]',
        outline:
          'border border-[var(--border-strong)] bg-transparent text-[var(--text-primary)] hover:bg-[var(--surface-muted)] hover:border-[#94A3B8]',
        ghost:
          'bg-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-muted)]',
        danger: 'bg-[#E5484D] text-white hover:bg-[#D1373C]',
      },
      size: {
        sm: 'min-h-9 px-3.5 py-2 text-xs',
        md: 'min-h-10 px-4.5 py-2 text-sm',
        lg: 'min-h-11 px-6 py-2.5 text-sm',
        icon: 'h-10 w-10',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return (
      <Comp
        ref={ref}
        className={cn(buttonVariants({ variant, size }), className)}
        {...props}
      />
    );
  }
);
Button.displayName = 'Button';
