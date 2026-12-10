import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

export function InfoModal({ isOpen, onClose, title, subtitle, children }) {
  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="bg-card border border-[var(--border-strong)] text-foreground sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-base font-semibold text-foreground">{title}</DialogTitle>
          {subtitle && (
            <DialogDescription className="text-xs text-muted-foreground">{subtitle}</DialogDescription>
          )}
        </DialogHeader>
        <div className="pt-2">{children}</div>
      </DialogContent>
    </Dialog>
  );
}
