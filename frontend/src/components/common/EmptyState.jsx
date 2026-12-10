import React from 'react';
import { Button } from '@/components/ui/button';

export function EmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
  secondaryAction,
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-14 px-6 rounded-lg border border-dashed border-[#8F9FA6]/22 bg-[#0E1318]">
      {Icon && (
        <div className="w-12 h-12 rounded-lg bg-[#141B22] border border-[#2EF2B8]/35 flex items-center justify-center mb-4">
          <Icon className="w-6 h-6 text-[#2EF2B8]" />
        </div>
      )}
      <h3 className="text-base font-semibold text-[#F2F6F5]">{title}</h3>
      <p className="text-sm text-[#8F9FA6] max-w-md mt-1.5 leading-relaxed">{description}</p>
      {(actionLabel || secondaryAction) && (
        <div className="flex flex-wrap items-center justify-center gap-3 mt-6">
          {actionLabel && onAction && (
            <Button
              onClick={onAction}
              className="rounded-md bg-[#2EF2B8] hover:bg-[#1CD6A0] text-[#080B0E] font-semibold"
            >
              {actionLabel}
            </Button>
          )}
          {secondaryAction}
        </div>
      )}
    </div>
  );
}
