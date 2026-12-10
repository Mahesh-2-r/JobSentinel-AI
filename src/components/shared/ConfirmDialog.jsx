import React from 'react';
import { AlertTriangle } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

export function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title = 'Confirm Action',
  message = 'Are you sure you want to proceed?',
  confirmLabel = 'Delete',
  cancelLabel = 'Cancel',
}) {
  return (
    <AlertDialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <AlertDialogContent className="bg-[#0E1318] border border-[#8F9FA6]/25 text-[#F2F6F5]">
        <AlertDialogHeader>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#FF4D6A]/12 border border-[#FF4D6A]/35 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5 text-[#FF4D6A]" />
            </div>
            <AlertDialogTitle className="text-base font-semibold text-[#F2F6F5]">
              {title}
            </AlertDialogTitle>
          </div>
          <AlertDialogDescription className="text-sm text-[#8F9FA6] leading-relaxed pt-2">
            {message}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel
            onClick={onClose}
            className="bg-transparent border-[#8F9FA6]/25 text-[#8F9FA6] hover:bg-[#141B22] hover:text-[#F2F6F5]"
          >
            {cancelLabel}
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className="bg-[#FF4D6A] hover:bg-[#FF4D6A]/90 text-[#080B0E] font-semibold"
          >
            {confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
