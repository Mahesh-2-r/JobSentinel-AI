import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'btn-ripple inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-semibold transition-[transform,background-color,border-color,color,box-shadow,opacity] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 active:scale-[0.97] motion-reduce:transform-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--emerald)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--surface-bg)] disabled:pointer-events-none disabled:opacity-50 disabled:hover:translate-y-0 cursor-pointer',
  {
    variants: {
      variant: {
        primary:
          'bg-[var(--emerald)] text-white hover:bg-[var(--emerald-hover)] shadow-[0_2px_6px_rgba(31,122,99,0.2),0_8px_18px_-6px_rgba(31,122,99,0.34)] hover:shadow-[0_4px_12px_rgba(31,122,99,0.28),0_12px_24px_-8px_rgba(31,122,99,0.42)]',
        navy:
          'bg-[var(--navy)] text-white hover:bg-[var(--navy-elevated)] shadow-[var(--shadow-card)] hover:shadow-[var(--shadow-card-hover)]',
        secondary:
          'bg-transparent text-[var(--navy)] dark:text-white border border-[var(--navy)] dark:border-white/30 hover:bg-[var(--navy)]/6 dark:hover:bg-white/10 shadow-[0_1px_2px_rgba(8,28,45,0.04)]',
        outline:
          'border border-[var(--border-strong)] bg-[var(--surface-card)] text-[var(--text-primary)] hover:bg-[var(--surface-muted)] hover:border-[var(--navy)]',
        ghost:
          'bg-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-muted)]',
        danger:
          'bg-[#DC2626] text-white hover:bg-[#B91C1C] shadow-[0_2px_6px_rgba(220,38,38,0.22)]',
      },
      size: {
        sm: 'min-h-9 px-3.5 py-1.5 text-xs',
        md: 'min-h-11 px-5 py-2.5 text-sm',
        lg: 'min-h-12 px-6 py-3 text-sm',
        icon: 'h-11 w-11',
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
