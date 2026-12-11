import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/utils/cn';

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors',
  {
    variants: {
      variant: {
        neutral: 'bg-[#F1F5F9] text-[#475569] border-[#E2E8F0]',
        primary: 'bg-[#EEF3FF] text-[#315EF5] border-[#C7D7FE]',
        low: 'bg-[#ECFDF3] text-[#16A36A] border-[#ABEFC6]',
        medium: 'bg-[#FFFAEB] text-[#B45309] border-[#FEDF89]',
        high: 'bg-[#FEF3F2] text-[#E5484D] border-[#FECDCA]',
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
