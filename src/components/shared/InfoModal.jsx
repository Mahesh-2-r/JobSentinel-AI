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
      <DialogContent className="bg-[#0E1318] border border-[#8F9FA6]/25 text-[#F2F6F5] sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-base font-semibold text-[#F2F6F5]">{title}</DialogTitle>
          {subtitle && (
            <DialogDescription className="text-xs text-[#8F9FA6]">{subtitle}</DialogDescription>
          )}
        </DialogHeader>
        <div className="pt-2">{children}</div>
      </DialogContent>
    </Dialog>
  );
}
