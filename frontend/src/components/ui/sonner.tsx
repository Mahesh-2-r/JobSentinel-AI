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
        success: <CircleCheck className="w-4 h-4 text-[var(--status-low)]" />,
        info: <Info className="w-4 h-4 text-[var(--status-info)]" />,
        warning: <TriangleAlert className="w-4 h-4 text-[var(--status-medium)]" />,
        error: <OctagonX className="w-4 h-4 text-[var(--status-high)]" />,
        loading: <Loader2 className="w-4 h-4 animate-spin text-[var(--emerald)]" />,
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
