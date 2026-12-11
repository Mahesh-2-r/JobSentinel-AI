import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-semibold transition-[transform,background-color,border-color,color,opacity] duration-150 ease-out hover:-translate-y-0.5 active:scale-[0.97] motion-reduce:transform-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315EF5] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F6F8FC] disabled:pointer-events-none disabled:opacity-50 disabled:hover:translate-y-0 cursor-pointer',
  {
    variants: {
      variant: {
        primary: 'bg-[#315EF5] text-white hover:bg-[#254EDB]',
        navy: 'bg-[#101B36] text-white hover:bg-[#192952]',
        secondary:
          'bg-white text-[#101B36] border border-[#CBD5E1] hover:bg-[#F8FAFC] hover:border-[#94A3B8]',
        outline:
          'border border-[#CBD5E1] bg-transparent text-[#101B36] hover:bg-white hover:border-[#94A3B8]',
        ghost:
          'bg-transparent text-[#475569] hover:text-[#101B36] hover:bg-[#E2E8F0]/55',
        danger: 'bg-[#E5484D] text-white hover:bg-[#D1373C]',
      },
      size: {
        sm: 'h-9 px-3.5 text-xs',
        md: 'h-10 px-4.5 text-sm',
        lg: 'h-11.5 px-6 text-sm',
        icon: 'h-9 w-9',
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
