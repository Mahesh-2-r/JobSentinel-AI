import React, { Suspense, lazy } from 'react';
import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AnimatePresence } from 'motion/react';
import { ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { getRoleHomePath, USER_ROLES } from '@/domain/opportunity';
import { useApp } from '@/app/providers/AppProvider';
import { WorkspaceShell } from '@/components/layout/DashboardLayout';

const LandingPage = lazy(() =>
  import('@/features/landing/LandingPage').then((m) => ({ default: m.LandingPage }))
);
const LoginPage = lazy(() =>
  import('@/features/auth/LoginPage').then((m) => ({ default: m.LoginPage }))
);
const RegisterPage = lazy(() =>
  import('@/features/auth/RegisterPage').then((m) => ({ default: m.RegisterPage }))
);
const ForgotPasswordPage = lazy(() =>
  import('@/features/auth/ForgotPasswordPage').then((m) => ({
    default: m.ForgotPasswordPage,
  }))
);
const DashboardPage = lazy(() =>
  import('@/features/dashboard/DashboardPage').then((m) => ({ default: m.DashboardPage }))
);
const AnalyzePage = lazy(() =>
  import('@/features/analyze/AnalyzePage').then((m) => ({ default: m.AnalyzePage }))
);
const ResultsPage = lazy(() =>
  import('@/features/results/ResultsPage').then((m) => ({ default: m.ResultsPage }))
);
const HistoryPage = lazy(() =>
  import('@/features/history/HistoryPage').then((m) => ({ default: m.HistoryPage }))
);
const SavedPage = lazy(() =>
  import('@/features/saved/SavedPage').then((m) => ({ default: m.SavedPage }))
);
const ReportScamPage = lazy(() =>
  import('@/features/report/ReportScamPage').then((m) => ({ default: m.ReportScamPage }))
);
const AwarenessPage = lazy(() =>
  import('@/features/awareness/AwarenessPage').then((m) => ({ default: m.AwarenessPage }))
);
const SettingsPage = lazy(() =>
  import('@/features/settings/SettingsPage').then((m) => ({ default: m.SettingsPage }))
);
const SupportPage = lazy(() =>
  import('@/features/support/SupportPage').then((m) => ({ default: m.SupportPage }))
);
const AdminDashboardPage = lazy(() =>
  import('@/features/admin/AdminDashboardPage').then((m) => ({
    default: m.AdminDashboardPage,
  }))
);
const AdminUsersPage = lazy(() =>
  import('@/features/admin/AdminUsersPage').then((m) => ({ default: m.AdminUsersPage }))
);
const AdminReportsPage = lazy(() =>
  import('@/features/admin/AdminReportsPage').then((m) => ({
    default: m.AdminReportsPage,
  }))
);
const AdminListingsPage = lazy(() =>
  import('@/features/admin/AdminListingsPage').then((m) => ({
    default: m.AdminListingsPage,
  }))
);
const RecruiterDashboardPage = lazy(() =>
  import('@/features/recruiter/RecruiterDashboardPage').then((m) => ({
    default: m.RecruiterDashboardPage,
  }))
);
const RecruiterSubmitJobPage = lazy(() =>
  import('@/features/recruiter/RecruiterSubmitJobPage').then((m) => ({
    default: m.RecruiterSubmitJobPage,
  }))
);
const RecruiterListingsPage = lazy(() =>
  import('@/features/recruiter/RecruiterListingsPage').then((m) => ({
    default: m.RecruiterListingsPage,
  }))
);

export const APP_PATHS = {
  HOME: '/',
  LOGIN: '/login',
  REGISTER: '/register',
  FORGOT_PASSWORD: '/forgot-password',
  DASHBOARD: '/dashboard',
  STUDENT_DASHBOARD: '/student/dashboard',
  ANALYZE: '/analyze',
  RESULTS: '/results/:id',
  HISTORY: '/history',
  SAVED: '/saved',
  REPORT: '/report',
  AWARENESS: '/awareness',
  SETTINGS: '/settings',
  PROFILE: '/profile',
  SUPPORT: '/support',
  ADMIN_DASHBOARD: '/admin/dashboard',
  ADMIN_USERS: '/admin/users',
  ADMIN_REPORTS: '/admin/reports',
  ADMIN_LISTINGS: '/admin/listings',
  ADMIN_PROFILE: '/admin/profile',
  RECRUITER_DASHBOARD: '/recruiter/dashboard',
  RECRUITER_SUBMIT: '/recruiter/submit',
  RECRUITER_LISTINGS: '/recruiter/listings',
  RECRUITER_PROFILE: '/recruiter/profile',
};

function RouteLoadingFallback() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center px-4 text-xs font-mono uppercase tracking-[0.16em] text-[var(--brand-primary)]">
      <span className="inline-flex items-center gap-2.5">
        <span className="w-2 h-2 rounded-full bg-[var(--brand-primary)] animate-pulse" />
        <span>Loading view...</span>
      </span>
    </div>
  );
}

function RoleProtectedRoute({ allowedRoles, children }) {
  const { auth, verifiedRole } = useApp();
  const location = useLocation();

  if (!auth.isAuthenticated || !verifiedRole) {
    return <Navigate to={APP_PATHS.LOGIN} state={{ from: location.pathname }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(verifiedRole)) {
    return <Navigate to={getRoleHomePath(verifiedRole)} replace />;
  }

  return children;
}

function RoleRedirect() {
  const { auth, verifiedRole } = useApp();
  if (!auth.isAuthenticated || !verifiedRole) {
    return <Navigate to={APP_PATHS.LOGIN} replace />;
  }
  return <Navigate to={getRoleHomePath(verifiedRole)} replace />;
}

function NotFoundPage() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background text-foreground px-4 text-center">
      <div className="w-14 h-14 rounded-lg bg-card border border-[var(--risk-high-border)] flex items-center justify-center mb-4">
        <ShieldAlert className="w-7 h-7 text-[var(--risk-high)]" />
      </div>
      <h1 className="text-3xl font-display font-bold text-foreground">404 — Page Not Found</h1>
      <p className="text-sm text-muted-foreground mt-2 max-w-md">
        The route you requested does not exist in ScamShield AI.
      </p>
      <div className="flex items-center gap-3 mt-6">
        <Button asChild variant="outline" className="rounded-md border-[var(--border-strong)] bg-transparent text-foreground hover:bg-secondary">
          <Link to="/">Back to Home</Link>
        </Button>
        <Button asChild className="rounded-md bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-primary-ink)] font-semibold">
          <Link to="/dashboard">Open Dashboard</Link>
        </Button>
      </div>
    </div>
  );
}

const PUBLIC_PATHS = new Set([
  APP_PATHS.HOME,
  APP_PATHS.LOGIN,
  APP_PATHS.REGISTER,
  APP_PATHS.FORGOT_PASSWORD,
]);

export function AppRoutes() {
  const location = useLocation();
  const routeGroupKey = PUBLIC_PATHS.has(location.pathname) ? location.pathname : 'app-shell';

  return (
    <Suspense fallback={<RouteLoadingFallback />}>
      <AnimatePresence mode="wait" initial={false}>
        <Routes location={location} key={routeGroupKey}>
          {/* Public Routes */}
          <Route path={APP_PATHS.HOME} element={<LandingPage />} />
          <Route path={APP_PATHS.LOGIN} element={<LoginPage />} />
          <Route path={APP_PATHS.REGISTER} element={<RegisterPage />} />
          <Route path={APP_PATHS.FORGOT_PASSWORD} element={<ForgotPasswordPage />} />

          {/* Authoritative Role Redirector */}
          <Route path={APP_PATHS.DASHBOARD} element={<RoleRedirect />} />

          {/* Persistent Anchored Workspace Shell across Student, Admin & Recruiter Portals */}
          <Route element={<WorkspaceShell />}>
            {/* Student / User Protected Routes */}
            <Route path={APP_PATHS.STUDENT_DASHBOARD} element={<RoleProtectedRoute allowedRoles={[USER_ROLES.STUDENT]}><DashboardPage /></RoleProtectedRoute>} />
            <Route path={APP_PATHS.ANALYZE} element={<RoleProtectedRoute allowedRoles={[USER_ROLES.STUDENT]}><AnalyzePage /></RoleProtectedRoute>} />
            <Route path="/student/analyze" element={<RoleProtectedRoute allowedRoles={[USER_ROLES.STUDENT]}><AnalyzePage /></RoleProtectedRoute>} />
            <Route path={APP_PATHS.RESULTS} element={<RoleProtectedRoute allowedRoles={[USER_ROLES.STUDENT]}><ResultsPage /></RoleProtectedRoute>} />
            <Route path="/student/results/:id" element={<RoleProtectedRoute allowedRoles={[USER_ROLES.STUDENT]}><ResultsPage /></RoleProtectedRoute>} />
            <Route path={APP_PATHS.HISTORY} element={<RoleProtectedRoute allowedRoles={[USER_ROLES.STUDENT]}><HistoryPage /></RoleProtectedRoute>} />
            <Route path="/student/history" element={<RoleProtectedRoute allowedRoles={[USER_ROLES.STUDENT]}><HistoryPage /></RoleProtectedRoute>} />
            <Route path={APP_PATHS.SAVED} element={<RoleProtectedRoute allowedRoles={[USER_ROLES.STUDENT]}><SavedPage /></RoleProtectedRoute>} />
            <Route path="/student/saved" element={<RoleProtectedRoute allowedRoles={[USER_ROLES.STUDENT]}><SavedPage /></RoleProtectedRoute>} />
            <Route path={APP_PATHS.REPORT} element={<RoleProtectedRoute allowedRoles={[USER_ROLES.STUDENT]}><ReportScamPage /></RoleProtectedRoute>} />
            <Route path="/student/report" element={<RoleProtectedRoute allowedRoles={[USER_ROLES.STUDENT]}><ReportScamPage /></RoleProtectedRoute>} />
            <Route path={APP_PATHS.AWARENESS} element={<RoleProtectedRoute allowedRoles={[USER_ROLES.STUDENT]}><AwarenessPage /></RoleProtectedRoute>} />
            <Route path="/student/awareness" element={<RoleProtectedRoute allowedRoles={[USER_ROLES.STUDENT]}><AwarenessPage /></RoleProtectedRoute>} />
            <Route path={APP_PATHS.SETTINGS} element={<RoleProtectedRoute allowedRoles={[USER_ROLES.STUDENT]}><SettingsPage /></RoleProtectedRoute>} />
            <Route path={APP_PATHS.PROFILE} element={<RoleProtectedRoute allowedRoles={[USER_ROLES.STUDENT]}><SettingsPage /></RoleProtectedRoute>} />
            <Route path="/student/profile" element={<RoleProtectedRoute allowedRoles={[USER_ROLES.STUDENT]}><SettingsPage /></RoleProtectedRoute>} />
            <Route path={APP_PATHS.SUPPORT} element={<RoleProtectedRoute allowedRoles={[USER_ROLES.STUDENT]}><SupportPage /></RoleProtectedRoute>} />

            {/* Admin Protected Routes */}
            <Route path={APP_PATHS.ADMIN_DASHBOARD} element={<RoleProtectedRoute allowedRoles={[USER_ROLES.ADMIN]}><AdminDashboardPage /></RoleProtectedRoute>} />
            <Route path={APP_PATHS.ADMIN_USERS} element={<RoleProtectedRoute allowedRoles={[USER_ROLES.ADMIN]}><AdminUsersPage /></RoleProtectedRoute>} />
            <Route path={APP_PATHS.ADMIN_REPORTS} element={<RoleProtectedRoute allowedRoles={[USER_ROLES.ADMIN]}><AdminReportsPage /></RoleProtectedRoute>} />
            <Route path={APP_PATHS.ADMIN_LISTINGS} element={<RoleProtectedRoute allowedRoles={[USER_ROLES.ADMIN]}><AdminListingsPage /></RoleProtectedRoute>} />
            <Route path={APP_PATHS.ADMIN_PROFILE} element={<RoleProtectedRoute allowedRoles={[USER_ROLES.ADMIN]}><SettingsPage /></RoleProtectedRoute>} />

            {/* Recruiter Protected Routes */}
            <Route path={APP_PATHS.RECRUITER_DASHBOARD} element={<RoleProtectedRoute allowedRoles={[USER_ROLES.RECRUITER]}><RecruiterDashboardPage /></RoleProtectedRoute>} />
            <Route path={APP_PATHS.RECRUITER_SUBMIT} element={<RoleProtectedRoute allowedRoles={[USER_ROLES.RECRUITER]}><RecruiterSubmitJobPage /></RoleProtectedRoute>} />
            <Route path={APP_PATHS.RECRUITER_LISTINGS} element={<RoleProtectedRoute allowedRoles={[USER_ROLES.RECRUITER]}><RecruiterListingsPage /></RoleProtectedRoute>} />
            <Route path={APP_PATHS.RECRUITER_PROFILE} element={<RoleProtectedRoute allowedRoles={[USER_ROLES.RECRUITER]}><SettingsPage /></RoleProtectedRoute>} />
          </Route>

          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </AnimatePresence>
    </Suspense>
  );
}
