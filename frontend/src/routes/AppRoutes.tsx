import { Suspense, lazy } from 'react';
import { Link, Navigate, Route, Routes } from 'react-router-dom';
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
const LoginPage = lazy(() =>
  import('@/pages/auth/LoginPage').then((m) => ({ default: m.LoginPage }))
);
const RegisterPage = lazy(() =>
  import('@/pages/auth/RegisterPage').then((m) => ({ default: m.RegisterPage }))
);
const JobSeekerDashboardPage = lazy(() =>
  import('@/pages/student/StudentDashboardPage').then((m) => ({
    default: m.StudentDashboardPage,
  }))
);
const JobSeekerHistoryPage = lazy(() =>
  import('@/pages/student/StudentHistoryPage').then((m) => ({
    default: m.StudentHistoryPage,
  }))
);
const ReportScamPage = lazy(() =>
  import('@/pages/student/ReportScamPage').then((m) => ({
    default: m.ReportScamPage,
  }))
);
const SavedJobsPage = lazy(() =>
  import('@/pages/student/SavedJobsPage').then((m) => ({
    default: m.SavedJobsPage,
  }))
);
const SafetyGuidelinesPage = lazy(() =>
  import('@/pages/student/SafetyGuidelinesPage').then((m) => ({
    default: m.SafetyGuidelinesPage,
  }))
);
const ProfilePage = lazy(() =>
  import('@/pages/student/ProfilePage').then((m) => ({
    default: m.ProfilePage,
  }))
);
const SettingsPage = lazy(() =>
  import('@/pages/student/SettingsPage').then((m) => ({
    default: m.SettingsPage,
  }))
);
const AdminThreatPulsePage = lazy(() => import('@/pages/admin/AdminThreatPulsePage').then((m) => ({ default: m.AdminThreatPulsePage })));
const AdminThreatMapPage = lazy(() => import('@/pages/admin/AdminThreatMapPage').then((m) => ({ default: m.AdminThreatMapPage })));
const AdminScamNetworkPage = lazy(() => import('@/pages/admin/AdminScamNetworkPage').then((m) => ({ default: m.AdminScamNetworkPage })));
const AdminScamDnaPage = lazy(() => import('@/pages/admin/AdminScamDnaPage').then((m) => ({ default: m.AdminScamDnaPage })));
const AdminRecruiterIntelPage = lazy(() => import('@/pages/admin/AdminRecruiterIntelPage').then((m) => ({ default: m.AdminRecruiterIntelPage })));
const AdminCaseManagementPage = lazy(() => import('@/pages/admin/AdminCaseManagementPage').then((m) => ({ default: m.AdminCaseManagementPage })));
const AdminBlackBoxPage = lazy(() => import('@/pages/admin/AdminBlackBoxPage').then((m) => ({ default: m.AdminBlackBoxPage })));
const AdminAiDecisionRoomPage = lazy(() => import('@/pages/admin/AdminAiDecisionRoomPage').then((m) => ({ default: m.AdminAiDecisionRoomPage })));
const AdminThreatForecastPage = lazy(() => import('@/pages/admin/AdminThreatForecastPage').then((m) => ({ default: m.AdminThreatForecastPage })));
const AdminRulesEnginePage = lazy(() => import('@/pages/admin/AdminRulesEnginePage').then((m) => ({ default: m.AdminRulesEnginePage })));
const AdminIncidentsPage = lazy(() => import('@/pages/admin/AdminIncidentsPage').then((m) => ({ default: m.AdminIncidentsPage })));
const AdminSafetyAlertsPage = lazy(() => import('@/pages/admin/AdminSafetyAlertsPage').then((m) => ({ default: m.AdminSafetyAlertsPage })));
const AdminSecurityPage = lazy(() => import('@/pages/admin/AdminSecurityPage').then((m) => ({ default: m.AdminSecurityPage })));
const AdminAuditLogsPage = lazy(() => import('@/pages/admin/AdminAuditLogsPage').then((m) => ({ default: m.AdminAuditLogsPage })));
const AdminSystemHealthPage = lazy(() => import('@/pages/admin/AdminSystemHealthPage').then((m) => ({ default: m.AdminSystemHealthPage })));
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
const AdminUsersPage = lazy(() =>
  import('@/pages/admin/AdminUsersPage').then((m) => ({
    default: m.AdminUsersPage,
  }))
);
const AdminJobsPage = lazy(() =>
  import('@/pages/admin/AdminJobsPage').then((m) => ({
    default: m.AdminJobsPage,
  }))
);
const AdminDatasetsPage = lazy(() =>
  import('@/pages/admin/AdminDatasetsPage').then((m) => ({
    default: m.AdminDatasetsPage,
  }))
);
const AdminModelsPage = lazy(() =>
  import('@/pages/admin/AdminModelsPage').then((m) => ({
    default: m.AdminModelsPage,
  }))
);
const AdminSettingsPage = lazy(() =>
  import('@/pages/admin/AdminSettingsPage').then((m) => ({
    default: m.AdminSettingsPage,
  }))
);

function RouteFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-[60vh] items-center justify-center px-4"
    >
      <div className="inline-flex items-center gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] px-4 py-3 text-xs font-medium text-[var(--text-secondary)] shadow-[var(--shadow-card)]">
        <Loader2 className="h-4 w-4 animate-spin text-[var(--emerald)]" />
        <span className="skeleton-shimmer h-3 w-24 rounded" aria-hidden="true" />
        <span>Loading view...</span>
      </div>
    </div>
  );
}

function NotFoundPage() {
  return (
    <PublicLayout>
      <section className="mx-auto max-w-xl px-4 py-24 text-center space-y-5">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--status-high-bg)] border border-[var(--status-high-border)] text-[#DC2626]">
          <ShieldAlert className="w-7 h-7" />
        </div>
        <h1 className="text-3xl font-bold text-[var(--text-primary)]">404 — Page Not Found</h1>
        <p className="text-sm text-[var(--text-secondary)]">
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
        {/* Pure Public Static / Marketing Pages */}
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

          {/* Role-Protected Job Seeker Workspace */}
          <Route
            path="/job-seeker/dashboard"
            element={
              <ProtectedRoute allowedRole="job_seeker">
                <JobSeekerDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/job-seeker/scan"
            element={
              <ProtectedRoute allowedRole="job_seeker">
                <ScanPage variant="job_seeker" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/job-seeker/analysis/:id"
            element={
              <ProtectedRoute allowedRole="job_seeker">
                <AnalysisResultPage variant="job_seeker" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/job-seeker/history"
            element={
              <ProtectedRoute allowedRole="job_seeker">
                <JobSeekerHistoryPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/job-seeker/saved-jobs"
            element={
              <ProtectedRoute allowedRole="job_seeker">
                <SavedJobsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/job-seeker/report-scam"
            element={
              <ProtectedRoute allowedRole="job_seeker">
                <ReportScamPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/job-seeker/safety-guidelines"
            element={
              <ProtectedRoute allowedRole="job_seeker">
                <SafetyGuidelinesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/job-seeker/profile"
            element={
              <ProtectedRoute allowedRole="job_seeker">
                <ProfilePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/job-seeker/settings"
            element={
              <ProtectedRoute allowedRole="job_seeker">
                <SettingsPage />
              </ProtectedRoute>
            }
          />

          {/* Legacy /student/* redirects to /job-seeker/* */}
          <Route path="/student/dashboard" element={<Navigate to="/job-seeker/dashboard" replace />} />
          <Route path="/student/scan" element={<Navigate to="/job-seeker/scan" replace />} />
          <Route path="/student/history" element={<Navigate to="/job-seeker/history" replace />} />
          <Route path="/student/report-scam" element={<Navigate to="/job-seeker/report-scam" replace />} />
          <Route path="/student/saved-jobs" element={<Navigate to="/job-seeker/saved-jobs" replace />} />
          <Route path="/student/safety-guidelines" element={<Navigate to="/job-seeker/safety-guidelines" replace />} />
          <Route path="/student/profile" element={<Navigate to="/job-seeker/profile" replace />} />
          <Route path="/student/settings" element={<Navigate to="/job-seeker/settings" replace />} />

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
            path="/admin/users"
            element={
              <ProtectedRoute allowedRole="admin">
                <AdminUsersPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/jobs"
            element={
              <ProtectedRoute allowedRole="admin">
                <AdminJobsPage />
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
          <Route
            path="/admin/datasets"
            element={
              <ProtectedRoute allowedRole="admin">
                <AdminDatasetsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/models"
            element={
              <ProtectedRoute allowedRole="admin">
                <AdminModelsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/settings"
            element={
              <ProtectedRoute allowedRole="admin">
                <AdminSettingsPage />
              </ProtectedRoute>
            }
          />
          <Route path="/admin/threat-pulse" element={<ProtectedRoute allowedRole="admin"><AdminThreatPulsePage /></ProtectedRoute>} />
          <Route path="/admin/threat-map" element={<ProtectedRoute allowedRole="admin"><AdminThreatMapPage /></ProtectedRoute>} />
          <Route path="/admin/scam-network" element={<ProtectedRoute allowedRole="admin"><AdminScamNetworkPage /></ProtectedRoute>} />
          <Route path="/admin/scam-dna" element={<ProtectedRoute allowedRole="admin"><AdminScamDnaPage /></ProtectedRoute>} />
          <Route path="/admin/recruiter-intel" element={<ProtectedRoute allowedRole="admin"><AdminRecruiterIntelPage /></ProtectedRoute>} />
          <Route path="/admin/cases" element={<ProtectedRoute allowedRole="admin"><AdminCaseManagementPage /></ProtectedRoute>} />
          <Route path="/admin/black-box" element={<ProtectedRoute allowedRole="admin"><AdminBlackBoxPage /></ProtectedRoute>} />
          <Route path="/admin/black-box/:id" element={<ProtectedRoute allowedRole="admin"><AdminBlackBoxPage /></ProtectedRoute>} />
          <Route path="/admin/ai-decisions" element={<ProtectedRoute allowedRole="admin"><AdminAiDecisionRoomPage /></ProtectedRoute>} />
          <Route path="/admin/salary-intelligence" element={<ProtectedRoute allowedRole="admin"><AdminDatasetsPage /></ProtectedRoute>} />
          <Route path="/admin/ai-eval" element={<ProtectedRoute allowedRole="admin"><AdminModelsPage /></ProtectedRoute>} />
          <Route path="/admin/threat-forecast" element={<ProtectedRoute allowedRole="admin"><AdminThreatForecastPage /></ProtectedRoute>} />
          <Route path="/admin/rules" element={<ProtectedRoute allowedRole="admin"><AdminRulesEnginePage /></ProtectedRoute>} />
          <Route path="/admin/incidents" element={<ProtectedRoute allowedRole="admin"><AdminIncidentsPage /></ProtectedRoute>} />
          <Route path="/admin/safety-alerts" element={<ProtectedRoute allowedRole="admin"><AdminSafetyAlertsPage /></ProtectedRoute>} />
          <Route path="/admin/security" element={<ProtectedRoute allowedRole="admin"><AdminSecurityPage /></ProtectedRoute>} />
          <Route path="/admin/audit-logs" element={<ProtectedRoute allowedRole="admin"><AdminAuditLogsPage /></ProtectedRoute>} />
          <Route path="/admin/system-health" element={<ProtectedRoute allowedRole="admin"><AdminSystemHealthPage /></ProtectedRoute>} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
}
