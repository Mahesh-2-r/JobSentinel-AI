import React, { useEffect } from 'react';
import { BrowserRouter, useLocation } from 'react-router-dom';
import { MotionConfig } from 'motion/react';
import { Toaster } from 'react-hot-toast';
import { AppProvider } from '@/app/providers/AppProvider';
import { AppRoutes } from '@/app/router/AppRoutes';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AppProvider>
        <BrowserRouter>
          <ScrollToTop />
          <AppRoutes />
          <Toaster
            position="bottom-right"
            toastOptions={{
              duration: 3500,
              style: {
                background: 'var(--card)',
                color: 'var(--foreground)',
                border: '1px solid var(--border-strong)',
                boxShadow: 'var(--shadow-card)',
                fontSize: '13px',
                borderRadius: '8px',
              },
            }}
          />
        </BrowserRouter>
      </AppProvider>
    </MotionConfig>
  );
}
