import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Button } from '@/components/ui/button';

export function EmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
  secondaryAction,
}) {
  const prefersReduced = useReducedMotion();

  return (
    <motion.div
      initial={{ opacity: 0, y: prefersReduced ? 0 : 8, scale: prefersReduced ? 1 : 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
      className="flex flex-col items-center justify-center text-center py-14 px-6 rounded-lg border border-dashed border-[var(--border-strong)] bg-card shadow-[var(--shadow-card)]"
    >
      {Icon && (
        <motion.div
          initial={prefersReduced ? false : { scale: 0.88, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.06, duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          className="w-12 h-12 rounded-lg bg-secondary border border-[var(--brand-primary)]/35 flex items-center justify-center mb-4"
        >
          <Icon className="w-6 h-6 text-[var(--brand-primary)]" />
        </motion.div>
      )}
      <h3 className="text-base font-semibold text-foreground">{title}</h3>
      <p className="text-sm text-muted-foreground max-w-md mt-1.5 leading-relaxed">{description}</p>
      {(actionLabel || secondaryAction) && (
        <div className="flex flex-wrap items-center justify-center gap-3 mt-6">
          {actionLabel && onAction && (
            <Button
              onClick={onAction}
              className="rounded-md bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-primary-ink)] font-semibold"
            >
              {actionLabel}
            </Button>
          )}
          {secondaryAction}
        </div>
      )}
    </motion.div>
  );
}
