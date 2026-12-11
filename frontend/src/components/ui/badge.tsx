import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/utils/cn';

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors',
  {
    variants: {
      variant: {
        neutral:
          'bg-[var(--status-info-bg)] text-[var(--status-info)] border-[var(--status-info-border)]',
        primary:
          'bg-[var(--emerald-soft)] text-[var(--emerald)] dark:text-[#66D1B6] border-[var(--status-low-border)]',
        low: 'bg-[var(--status-low-bg)] text-[var(--status-low)] border-[var(--status-low-border)]',
        medium:
          'bg-[var(--status-medium-bg)] text-[#B45309] dark:text-[#FBBF24] border-[var(--status-medium-border)]',
        high: 'bg-[var(--status-high-bg)] text-[#DC2626] dark:text-[#F87171] border-[var(--status-high-border)]',
      },
    },
    defaultVariants: {
      variant: 'neutral',
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
