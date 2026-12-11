import * as React from 'react';
import { cn } from '@/utils/cn';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {}

export const Card = React.forwardRef<HTMLDivElement, CardProps>(
  ({ className, ...props }, ref) => (
    <div
      ref={ref}
      className={cn(
        'rounded-xl bg-[var(--surface-card)] border border-[var(--border-subtle)] shadow-[0_1px_2px_rgba(17,24,39,0.04),0_8px_24px_-12px_rgba(17,24,39,0.07)] dark:shadow-[0_1px_2px_rgba(0,0,0,0.35),0_12px_28px_-14px_rgba(0,0,0,0.55)]',
        className
      )}
      {...props}
    />
  )
);
Card.displayName = 'Card';
