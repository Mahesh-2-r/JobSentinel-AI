import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Eye,
  EyeOff,
  Lock,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { motion } from 'motion/react';
import { toast } from 'sonner';
import { PublicLayout } from '@/layouts/PublicLayout';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/context/AuthContext';

export function AdminLoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { signInAdmin, demoAdminCredentials } = useAuth();

  const routeState = (location.state || {}) as { from?: string };

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleUseDemo = () => {
    setEmail(demoAdminCredentials.email);
    setPassword(demoAdminCredentials.password);
    setError('');
    toast.info('Demo admin credentials filled.');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      const msg = 'Please enter a valid administrator email address.';
      setError(msg);
      toast.error(msg);
      return;
    }
    if (!password) {
      const msg = 'Please enter your administrator password.';
      setError(msg);
      toast.error(msg);
      return;
    }

    setSubmitting(true);
    try {
      await signInAdmin({ email, password, rememberMe });
      toast.success('Signed in to admin console.');
      const target =
        routeState.from && routeState.from.startsWith('/admin')
          ? routeState.from
          : '/admin/dashboard';
      navigate(target, { replace: true });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Administrator sign-in failed.';
      setError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PublicLayout>
      <section className="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="mb-6">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#475569] hover:text-[#101B36]"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Home
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="lg:col-span-7"
          >
            <Card className="p-6 sm:p-8 space-y-6 border-[#CBD5E1]">
              <div className="space-y-2">
                <Badge variant="neutral" className="font-mono">
                  <Lock className="w-3 h-3" />
                  Restricted Admin Portal
                </Badge>
                <h1 className="font-display text-2xl font-extrabold text-[var(--text-primary)] sm:text-3xl tracking-tight">
                  Administrator Sign In
                </h1>
                <p className="text-sm text-[#475569]">
                  Access platform overview metrics and moderate user-submitted scam reports. Public
                  registration is disabled for administrator accounts.
                </p>
              </div>

              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-xl border border-[#FECDCA] bg-[#FEF3F2] p-3.5 text-xs text-[#B42318]"
                >
                  <AlertCircle className="w-4 h-4 text-[#E5484D] shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                <div className="space-y-1.5">
                  <label htmlFor="admin-email" className="block text-xs font-semibold text-[#101B36]">
                    Admin Email
                  </label>
                  <input
                    id="admin-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@jobsentinel.demo"
                    className="min-h-11 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--surface-card)] px-3.5 text-base sm:text-sm text-[var(--text-primary)] placeholder:text-[var(--cool-gray)] focus:border-[var(--emerald)] focus:outline-none focus:ring-2 focus:ring-[var(--emerald)]/22"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="admin-password" className="block text-xs font-semibold text-[#101B36]">
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="admin-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter administrator password"
                      className="min-h-11 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--surface-card)] pl-3.5 pr-11 text-base sm:text-sm text-[var(--text-primary)] placeholder:text-[var(--cool-gray)] focus:border-[var(--emerald)] focus:outline-none focus:ring-2 focus:ring-[var(--emerald)]/22"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#64748B] hover:text-[#101B36] cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <label className="inline-flex items-center gap-2 text-xs text-[#475569] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="h-4 w-4 rounded border-[var(--border-strong)] accent-[var(--emerald)] focus:ring-[var(--emerald)]"
                  />
                  Keep demo admin session signed in
                </label>

                <Button
                  type="submit"
                  variant="navy"
                  size="lg"
                  className="w-full"
                  disabled={submitting}
                >
                  <ShieldCheck className="w-4 h-4" />
                  {submitting ? 'Verifying...' : 'Sign In to Admin Console'}
                </Button>
              </form>
            </Card>
          </motion.div>

          <aside className="lg:col-span-5 space-y-4">
            <Card className="p-6 bg-[var(--navy)] text-white border-white/15 space-y-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#E5484D]/20 text-[#FCA5A5]">
                  <ShieldAlert className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-white">Demo Admin Credentials</h2>
                  <p className="text-[11px] text-slate-300">
                    Frontend demonstration role only
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-white/10 bg-white/5 p-3.5 space-y-1.5 font-mono text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-400">Email:</span>
                  <span className="text-white">{demoAdminCredentials.email}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-400">Password:</span>
                  <span className="text-white">{demoAdminCredentials.password}</span>
                </div>
              </div>

              <Button
                type="button"
                variant="primary"
                size="sm"
                className="w-full"
                onClick={handleUseDemo}
              >
                Autofill Demo Admin Credentials
              </Button>
            </Card>

            <Card className="p-5 space-y-2 text-xs text-[#475569]">
              <p className="font-semibold text-[var(--text-primary)]">Are you a Job Seeker?</p>
              <Link to="/login" className="block font-medium text-[var(--emerald)] dark:text-[#66D1B6] hover:underline">
                → Go to Job Seeker Login (/login)
              </Link>
            </Card>
          </aside>
        </div>
      </section>
    </PublicLayout>
  );
}
