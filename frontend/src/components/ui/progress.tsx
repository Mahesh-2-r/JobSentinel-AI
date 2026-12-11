'use client';

import * as React from 'react';
import { Progress as ProgressPrime } from 'radix-ui';
import { motion, useReducedMotion } from 'motion/react';
import { cn } from '@/lib/utils';

type ProgressProps = ProgressPrimitiveProps & {
  indicatorClassName?: string;
  indicatorStyle?: React.CSSProperties;
};

function Progress({
  className,
  indicatorClassName,
  indicatorStyle,
  ...props
}: ProgressProps) {
  return (
    <ProgressPrimitive
      className={cn(
        'bg-primary/20 relative h-2 w-full overflow-hidden rounded-full',
        className,
      )}
      {...props}
    >
      <ProgressIndicatorPrimitive
        className={cn('bg-primary rounded-full h-full w-full flex-1', indicatorClassName)}
        style={indicatorStyle}
      />
    </ProgressPrimitive>
  );
}

export { Progress, type ProgressProps };

type ProgressContextType = {
  value: number;
};

const [ProgressProvider, useProgress] =
  getStrictContext<ProgressContextType>('ProgressContext');

type ProgressPrimitiveProps = React.ComponentProps<typeof ProgressPrime.Root>;

function ProgressPrimitive(props: ProgressPrimitiveProps) {
  return (
    <ProgressProvider value={{ value: props.value ?? 0 }}>
      <ProgressPrime.Root data-slot="progress" {...props} />
    </ProgressProvider>
  );
}

const MotionProgressIndicator = motion.create(ProgressPrime.Indicator);

type ProgressIndicatorProps = React.ComponentProps<typeof MotionProgressIndicator>;

function ProgressIndicatorPrimitive({
  transition = { duration: 0.45, ease: 'easeOut' },
  ...props
}: ProgressIndicatorProps) {
  const { value } = useProgress();
  const prefersReduced = useReducedMotion();
  const clamped = Math.max(0, Math.min(100, value || 0));

  return (
    <MotionProgressIndicator
      data-slot="progress-indicator"
      initial={{ x: prefersReduced ? `-${100 - clamped}%` : '-100%' }}
      animate={{ x: `-${100 - clamped}%` }}
      transition={prefersReduced ? { duration: 0 } : transition}
      {...props}
    />
  );
}

function getStrictContext<T>(
  name?: string,
): readonly [
  ({
    value,
    children,
  }: {
    value: T;
    children?: React.ReactNode;
  }) => React.JSX.Element,
  () => T,
] {
  const Context = React.createContext<T | undefined>(undefined);

  const Provider = ({
    value,
    children,
  }: {
    value: T;
    children?: React.ReactNode;
  }) => <Context.Provider value={value}>{children}</Context.Provider>;

  const useSafeContext = () => {
    const ctx = React.useContext(Context);
    if (ctx === undefined) {
      throw new Error(`useContext must be used within ${name ?? 'a Provider'}`);
    }
    return ctx;
  };

  return [Provider, useSafeContext] as const;
}

export { getStrictContext };
