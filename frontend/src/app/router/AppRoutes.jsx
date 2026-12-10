import React from 'react';
import { Link, Route, Routes } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { APP_PATHS } from '@/app/config/navigation';
import { LandingPage } from '@/features/landing/LandingPage';
import { LoginPage } from '@/features/auth/LoginPage';
import { RegisterPage } from '@/features/auth/RegisterPage';
import { ForgotPasswordPage } from '@/features/auth/ForgotPasswordPage';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { AnalyzePage } from '@/features/analyze/AnalyzePage';
import { ResultsPage } from '@/features/results/ResultsPage';
import { HistoryPage } from '@/features/history/HistoryPage';
import { SavedPage } from '@/features/saved/SavedPage';
import { AwarenessPage } from '@/features/awareness/AwarenessPage';
import { SettingsPage } from '@/features/settings/SettingsPage';
import { SupportPage } from '@/features/support/SupportPage';

export { APP_PATHS };

function NotFoundPage() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#080B0E] text-[#F2F6F5] px-4 text-center">
      <div className="w-14 h-14 rounded-lg bg-[#0E1318] border border-[#FF4D6A]/35 flex items-center justify-center mb-4">
        <ShieldAlert className="w-7 h-7 text-[#FF4D6A]" />
      </div>
      <h1 className="text-3xl font-display font-bold text-[#F2F6F5]">404 — Page Not Found</h1>
      <p className="text-sm text-[#8F9FA6] mt-2 max-w-md">
        The route you requested does not exist in ScamShield AI.
      </p>
      <div className="flex items-center gap-3 mt-6">
        <Button asChild variant="outline" className="rounded-md border-[#8F9FA6]/25 bg-transparent text-[#F2F6F5] hover:bg-[#141B22]">
          <Link to="/">Back to Home</Link>
        </Button>
        <Button asChild className="rounded-md bg-[#2EF2B8] hover:bg-[#1CD6A0] text-[#080B0E] font-semibold">
          <Link to="/dashboard">Open Dashboard</Link>
        </Button>
      </div>
    </div>
  );
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path={APP_PATHS.HOME} element={<LandingPage />} />
      <Route path={APP_PATHS.LOGIN} element={<LoginPage />} />
      <Route path={APP_PATHS.REGISTER} element={<RegisterPage />} />
      <Route path={APP_PATHS.FORGOT_PASSWORD} element={<ForgotPasswordPage />} />
      <Route path={APP_PATHS.DASHBOARD} element={<DashboardPage />} />
      <Route path={APP_PATHS.ANALYZE} element={<AnalyzePage />} />
      <Route path={APP_PATHS.RESULTS} element={<ResultsPage />} />
      <Route path={APP_PATHS.HISTORY} element={<HistoryPage />} />
      <Route path={APP_PATHS.SAVED} element={<SavedPage />} />
      <Route path={APP_PATHS.AWARENESS} element={<AwarenessPage />} />
      <Route path={APP_PATHS.SETTINGS} element={<SettingsPage />} />
      <Route path={APP_PATHS.SUPPORT} element={<SupportPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
