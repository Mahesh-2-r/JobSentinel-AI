import { Suspense, lazy } from 'react';
import { Link, Route, Routes } from 'react-router-dom';
import { Loader2, ShieldAlert } from 'lucide-react';
import { PublicLayout } from '@/layouts/PublicLayout';
import { Button } from '@/components/ui/button';

const WorkspaceShell = lazy(() =>
  import('@/routes/WorkspaceShell').then((m) => ({ default: m.WorkspaceShell }))
);
const ProtectedRoute = lazy(() =>
  import('@/routes/ProtectedRoute').then((m) => ({ default: m.ProtectedRoute }))
);

const LandingPage = lazy(() =>
  import('@/pages/public/LandingPage').then((m) => ({ default: m.LandingPage }))
);
const ScanPage = lazy(() =>
  import('@/pages/public/ScanPage').then((m) => ({ default: m.ScanPage }))
);
const AnalysisResultPage = lazy(() =>
  import('@/pages/public/AnalysisResultPage').then((m) => ({
    default: m.AnalysisResultPage,
  }))
);
const ContactPage = lazy(() =>
  import('@/pages/public/ContactPage').then((m) => ({ default: m.ContactPage }))
);
const PrivacyPolicyPage = lazy(() =>
  import('@/pages/public/PrivacyPolicyPage').then((m) => ({
    default: m.PrivacyPolicyPage,
  }))
);
const TermsPage = lazy(() =>
  import('@/pages/public/TermsPage').then((m) => ({ default: m.TermsPage }))
);
const ComingSoonPage = lazy(() =>
  import('@/pages/public/ComingSoonPage').then((m) => ({
    default: m.ComingSoonPage,
  }))
);
const LoginPage = lazy(() =>
  import('@/pages/auth/LoginPage').then((m) => ({ default: m.LoginPage }))
);
const RegisterPage = lazy(() =>
  import('@/pages/auth/RegisterPage').then((m) => ({ default: m.RegisterPage }))
);
const StudentDashboardPage = lazy(() =>
  import('@/pages/student/StudentDashboardPage').then((m) => ({
    default: m.StudentDashboardPage,
  }))
);
const StudentHistoryPage = lazy(() =>
  import('@/pages/student/StudentHistoryPage').then((m) => ({
    default: m.StudentHistoryPage,
  }))
);
const ReportScamPage = lazy(() =>
  import('@/pages/student/ReportScamPage').then((m) => ({
    default: m.ReportScamPage,
  }))
);
const AdminLoginPage = lazy(() =>
  import('@/pages/admin/AdminLoginPage').then((m) => ({
    default: m.AdminLoginPage,
  }))
);
const AdminDashboardPage = lazy(() =>
  import('@/pages/admin/AdminDashboardPage').then((m) => ({
    default: m.AdminDashboardPage,
  }))
);
const AdminReportsPage = lazy(() =>
  import('@/pages/admin/AdminReportsPage').then((m) => ({
    default: m.AdminReportsPage,
  }))
);

function RouteFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-[60vh] items-center justify-center px-4"
    >
      <div className="inline-flex items-center gap-2.5 rounded-xl border border-[#E2E8F0] bg-white px-4 py-2.5 text-xs font-medium text-[#475569] shadow-2xs">
        <Loader2 className="h-4 w-4 animate-spin text-[#315EF5]" />
        <span>Loading view...</span>
      </div>
    </div>
  );
}

function NotFoundPage() {
  return (
    <PublicLayout>
      <section className="mx-auto max-w-xl px-4 py-24 text-center space-y-5">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FEF3F2] border border-[#FECDCA] text-[#E5484D]">
          <ShieldAlert className="w-7 h-7" />
        </div>
        <h1 className="text-3xl font-bold text-[#101B36]">404 — Page Not Found</h1>
        <p className="text-sm text-[#475569]">
          The page you requested does not exist on JobSentinel AI.
        </p>
        <div className="flex items-center justify-center gap-3">
          <Button asChild variant="primary">
            <Link to="/">Back to Home</Link>
          </Button>
        </div>
      </section>
    </PublicLayout>
  );
}

export function AppRoutes() {
  return (
    <Suspense fallback={<RouteFallback />}>
      <Routes>
        {/* Pure Public Static / Marketing Pages (no axios, no mocks, no motion on initial load) */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/privacy" element={<PrivacyPolicyPage />} />
        <Route path="/terms" element={<TermsPage />} />

        {/* Interactive Application Routes wrapped with shared Auth, Analysis & Motion Providers */}
        <Route element={<WorkspaceShell />}>
          <Route path="/scan" element={<ScanPage variant="public" />} />
          <Route path="/analysis/:id" element={<AnalysisResultPage variant="public" />} />

          {/* Authentication Pages */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/admin/login" element={<AdminLoginPage />} />

          {/* Role-Protected Student Workspace */}
          <Route
            path="/student/dashboard"
            element={
              <ProtectedRoute allowedRole="student">
                <StudentDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/student/scan"
            element={
              <ProtectedRoute allowedRole="student">
                <ScanPage variant="student" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/student/analysis/:id"
            element={
              <ProtectedRoute allowedRole="student">
                <AnalysisResultPage variant="student" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/student/history"
            element={
              <ProtectedRoute allowedRole="student">
                <StudentHistoryPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/student/report-scam"
            element={
              <ProtectedRoute allowedRole="student">
                <ReportScamPage />
              </ProtectedRoute>
            }
          />

          {/* Coming Soon Secondary Student Pages */}
          <Route
            path="/student/saved-jobs"
            element={
              <ProtectedRoute allowedRole="student">
                <ComingSoonPage
                  variant="student"
                  title="Saved Jobs"
                  phaseLabel="Coming soon"
                  description="Dedicated saved jobs library and comparison view is coming soon."
                />
              </ProtectedRoute>
            }
          />
          <Route
            path="/student/safety-guidelines"
            element={
              <ProtectedRoute allowedRole="student">
                <ComingSoonPage
                  variant="student"
                  title="Safety Guidelines"
                  phaseLabel="Coming soon"
                  description="Interactive student safety checklist and guides inside the portal are coming soon."
                />
              </ProtectedRoute>
            }
          />
          <Route
            path="/student/profile"
            element={
              <ProtectedRoute allowedRole="student">
                <ComingSoonPage
                  variant="student"
                  title="My Profile"
                  phaseLabel="Coming soon"
                  description="Student profile editor is coming soon."
                />
              </ProtectedRoute>
            }
          />
          <Route
            path="/student/settings"
            element={
              <ProtectedRoute allowedRole="student">
                <ComingSoonPage
                  variant="student"
                  title="Settings"
                  phaseLabel="Coming soon"
                  description="Notification and account settings are coming soon."
                />
              </ProtectedRoute>
            }
          />

          {/* Role-Protected Admin Workspace */}
          <Route
            path="/admin/dashboard"
            element={
              <ProtectedRoute allowedRole="admin">
                <AdminDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/scam-reports"
            element={
              <ProtectedRoute allowedRole="admin">
                <AdminReportsPage />
              </ProtectedRoute>
            }
          />

          {/* Coming Soon Secondary Admin Pages */}
          <Route
            path="/admin/users"
            element={
              <ProtectedRoute allowedRole="admin">
                <ComingSoonPage
                  variant="admin"
                  title="User Management"
                  phaseLabel="Coming soon"
                  description="Administrator user directory and account status controls are coming soon."
                />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/jobs"
            element={
              <ProtectedRoute allowedRole="admin">
                <ComingSoonPage
                  variant="admin"
                  title="Job Monitoring"
                  phaseLabel="Coming soon"
                  description="Cross-user analyzed job listings monitoring console is coming soon."
                />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/datasets"
            element={
              <ProtectedRoute allowedRole="admin">
                <ComingSoonPage
                  variant="admin"
                  title="Dataset Management"
                  phaseLabel="Coming soon"
                  description="Training dataset overview and upload UI are coming soon."
                />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/models"
            element={
              <ProtectedRoute allowedRole="admin">
                <ComingSoonPage
                  variant="admin"
                  title="Model Monitoring"
                  phaseLabel="Coming soon"
                  description="Model version and evaluation metrics monitoring are coming soon until the trained AI model is connected."
                />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/settings"
            element={
              <ProtectedRoute allowedRole="admin">
                <ComingSoonPage
                  variant="admin"
                  title="Admin Settings"
                  phaseLabel="Coming soon"
                  description="Administrator console preferences are coming soon."
                />
              </ProtectedRoute>
            }
          />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
}
