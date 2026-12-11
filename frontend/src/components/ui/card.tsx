import * as React from 'react';
import { cn } from '@/utils/cn';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  interactive?: boolean;
}

export const Card = React.forwardRef<HTMLDivElement, CardProps>(
  ({ className, interactive = false, ...props }, ref) => (
    <div
      ref={ref}
      className={cn(
        'card rounded-xl bg-[var(--surface-card)] border border-[var(--border-subtle)] shadow-[var(--shadow-card)] transition-[transform,box-shadow,border-color] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)]',
        interactive &&
          'hover:scale-[1.02] hover:border-[var(--border-strong)] hover:shadow-[var(--shadow-card-hover)] motion-reduce:hover:scale-100',
        className
      )}
      {...props}
    />
  )
);
Card.displayName = 'Card';
