import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import type { UserRole } from '@/types/auth.types';

interface ProtectedRouteProps {
  allowedRole: UserRole;
  children: ReactNode;
}

export function ProtectedRoute({ allowedRole, children }: ProtectedRouteProps) {
  const { session } = useAuth();
  const location = useLocation();

  if (!session.isAuthenticated || !session.role) {
    const loginPath = allowedRole === 'admin' ? '/admin/login' : '/login';
    return (
      <Navigate
        to={loginPath}
        state={{ from: `${location.pathname}${location.search}` }}
        replace
      />
    );
  }

  if (session.role !== allowedRole) {
    const fallbackPath =
      session.role === 'admin' ? '/admin/dashboard' : '/job-seeker/dashboard';
    return <Navigate to={fallbackPath} replace />;
  }

  return <>{children}</>;
}
