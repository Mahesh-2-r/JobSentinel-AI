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
            position="top-right"
            toastOptions={{
              duration: 3500,
              style: {
                background: '#0E1318',
                color: '#F2F6F5',
                border: '1px solid rgba(46, 242, 184, 0.3)',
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
