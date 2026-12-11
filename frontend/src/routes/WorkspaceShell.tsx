import { Outlet } from 'react-router-dom';
import { MotionConfig } from 'motion/react';
import { AuthProvider } from '@/context/AuthContext';
import { AnalysisProvider } from '@/context/AnalysisContext';

export function WorkspaceShell() {
  return (
    <MotionConfig reducedMotion="user">
      <AuthProvider>
        <AnalysisProvider>
          <Outlet />
        </AnalysisProvider>
      </AuthProvider>
    </MotionConfig>
  );
}
