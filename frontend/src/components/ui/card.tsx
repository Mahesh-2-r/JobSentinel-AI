import * as React from 'react';
import { cn } from '@/utils/cn';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {}

export const Card = React.forwardRef<HTMLDivElement, CardProps>(
  ({ className, ...props }, ref) => (
    <div
      ref={ref}
      className={cn(
        'rounded-xl bg-white border border-[#E2E8F0] shadow-[0_1px_2px_rgba(16,27,54,0.04),0_8px_24px_-12px_rgba(16,27,54,0.07)] dark:shadow-[0_1px_2px_rgba(0,0,0,0.35),0_10px_28px_-12px_rgba(0,0,0,0.5)]',
        className
      )}
      {...props}
    />
  )
);
Card.displayName = 'Card';
