import * as React from 'react';
import { cn } from '@/lib/utils';

export type InputProps = React.InputHTMLAttributes<HTMLInputElement>;

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type = 'text', ...props }, ref) => (
    <input
      ref={ref}
      type={type}
      className={cn(
        'flex min-h-11 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--surface-card)] px-3.5 py-2.5 text-base sm:text-sm text-[var(--text-primary)] placeholder:text-[var(--cool-gray)] transition-[border-color,box-shadow,background-color] duration-200 focus:border-[var(--emerald)] focus:outline-none focus:ring-2 focus:ring-[var(--emerald)]/22 disabled:cursor-not-allowed disabled:opacity-50 aria-[invalid=true]:border-[#DC2626] aria-[invalid=true]:focus:border-[#DC2626] aria-[invalid=true]:focus:ring-[#DC2626]/20',
        className
      )}
      {...props}
    />
  )
);
Input.displayName = 'Input';
