import * as React from 'react';
import { cn } from '@/lib/utils';

export type InputProps = React.InputHTMLAttributes<HTMLInputElement>;

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type = 'text', ...props }, ref) => (
    <input
      ref={ref}
      type={type}
      className={cn(
        'flex min-h-11 w-full rounded-lg border border-[#CBD5E1] bg-[var(--surface-card)] px-3.5 py-2.5 text-base sm:text-sm text-[var(--text-primary)] placeholder:text-[#94A3B8] transition-[border-color,box-shadow,background-color] duration-150 focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 disabled:cursor-not-allowed disabled:opacity-50 aria-[invalid=true]:border-[#E5484D] aria-[invalid=true]:focus:border-[#E5484D] aria-[invalid=true]:focus:ring-[#E5484D]/20 dark:border-[#334155] dark:placeholder:text-[#64748B]',
        className
      )}
      {...props}
    />
  )
);
Input.displayName = 'Input';

