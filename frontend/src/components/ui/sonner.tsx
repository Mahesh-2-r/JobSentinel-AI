import type { CSSProperties } from 'react';
import {
  CircleCheck,
  Info,
  Loader2,
  OctagonX,
  TriangleAlert,
} from 'lucide-react';
import { Toaster as Sonner, type ToasterProps } from 'sonner';
import { useTheme } from '@/context/ThemeContext';

export function Toaster(props: ToasterProps) {
  const { theme } = useTheme();

  return (
    <Sonner
      theme={theme}
      position="bottom-right"
      richColors
      closeButton
      className="toaster group"
      icons={{
        success: <CircleCheck className="w-4 h-4 text-[#16A36A]" />,
        info: <Info className="w-4 h-4 text-[#315EF5]" />,
        warning: <TriangleAlert className="w-4 h-4 text-[#F2A93B]" />,
        error: <OctagonX className="w-4 h-4 text-[#E5484D]" />,
        loading: <Loader2 className="w-4 h-4 animate-spin text-[#315EF5]" />,
      }}
      style={
        {
          '--normal-bg': 'var(--surface-card)',
          '--normal-text': 'var(--text-primary)',
          '--normal-border': 'var(--border-subtle)',
          '--border-radius': '12px',
        } as CSSProperties
      }
      {...props}
    />
  );
}
