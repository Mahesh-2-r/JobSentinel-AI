import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Info,
  LogIn,
  ShieldCheck,
} from 'lucide-react';
import { motion } from 'motion/react';
import { toast } from 'sonner';
import { PublicLayout } from '@/layouts/PublicLayout';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/context/AuthContext';

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { signInStudent, demoCredentials } = useAuth();

  const routeState = (location.state || {}) as {
    from?: string;
    registeredEmail?: string;
    registrationSuccess?: boolean;
  };

  const [email, setEmail] = useState(routeState.registeredEmail || '');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [forgotNotice, setForgotNotice] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleUseDemo = () => {
    setEmail(demoCredentials.email);
    setPassword(demoCredentials.password);
    setError('');
    toast.info('Demo student credentials filled.');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setForgotNotice(false);

    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      const msg = 'Please enter a valid email address.';
      setError(msg);
      toast.error(msg);
      return;
    }
    if (!password) {
      const msg = 'Please enter your password.';
      setError(msg);
      toast.error(msg);
      return;
    }

    setSubmitting(true);
    try {
      await signInStudent({ email, password, rememberMe });
      toast.success('Signed in to student workspace.');
      const target =
        routeState.from && routeState.from.startsWith('/student')
          ? routeState.from
          : '/student/dashboard';
      navigate(target, { replace: true });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to sign in.';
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
          {/* Login Form Card */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="lg:col-span-7"
          >
            <Card className="p-6 sm:p-8 space-y-6">
              <div className="space-y-2">
                <Badge variant="primary">Student / Job Seeker Portal</Badge>
                <h1 className="text-2xl font-extrabold text-[#101B36] sm:text-3xl">
                  Sign in to JobSentinel AI
                </h1>
                <p className="text-sm text-[#475569]">
                  Access your student dashboard, scan history, and scam reporting tools.
                </p>
              </div>

              {routeState.registrationSuccess && (
                <div className="flex items-start gap-2.5 rounded-xl border border-[#ABEFC6] bg-[#ECFDF3] p-3.5 text-xs text-[#065F46]">
                  <CheckCircle2 className="w-4 h-4 text-[#16A36A] shrink-0 mt-0.5" />
                  <span>
                    Registration complete! Sign in below with your new student credentials.
                  </span>
                </div>
              )}

              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-xl border border-[#FECDCA] bg-[#FEF3F2] p-3.5 text-xs text-[#B42318]"
                >
                  <AlertCircle className="w-4 h-4 text-[#E5484D] shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {forgotNotice && (
                <div className="flex items-start gap-2.5 rounded-xl border border-[#C7D7FE] bg-[#EEF3FF] p-3.5 text-xs text-[#1E40AF]">
                  <Info className="w-4 h-4 text-[#315EF5] shrink-0 mt-0.5" />
                  <span>
                    Password reset is coming soon in future backend authentication. Use the demo
                    student credentials on the right to explore immediately.
                  </span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                <div className="space-y-1.5">
                  <label htmlFor="login-email" className="block text-xs font-semibold text-[#101B36]">
                    Email Address
                  </label>
                  <input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="student@jobsentinel.demo"
                    className="h-10.5 w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 text-sm text-[#101B36] placeholder:text-[#94A3B8] focus:border-[#315EF5] focus:outline-none focus:ring-2 focus:ring-[#315EF5]/20"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="login-password" className="block text-xs font-semibold text-[#101B36]">
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="h-10.5 w-full rounded-lg border border-[#CBD5E1] bg-white pl-3.5 pr-10 text-sm text-[#101B36] placeholder:text-[#94A3B8] focus:border-[#315EF5] focus:outline-none focus:ring-2 focus:ring-[#315EF5]/20"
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

                <div className="flex items-center justify-between gap-2 pt-1">
                  <label className="inline-flex items-center gap-2 text-xs text-[#475569] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="h-4 w-4 rounded border-[#CBD5E1] text-[#315EF5] focus:ring-[#315EF5]"
                    />
                    Remember me
                  </label>

                  <button
                    type="button"
                    onClick={() => setForgotNotice(true)}
                    className="text-xs font-semibold text-[#315EF5] hover:underline cursor-pointer"
                  >
                    Forgot Password?
                  </button>
                </div>

                <div className="flex flex-col gap-2.5 pt-2 sm:flex-row">
                  <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    className="flex-1"
                    disabled={submitting}
                  >
                    <LogIn className="w-4 h-4" />
                    {submitting ? 'Signing in...' : 'Login'}
                  </Button>
                  <Button asChild variant="secondary" size="lg" className="flex-1">
                    <Link to="/register">Create Account</Link>
                  </Button>
                </div>
              </form>
            </Card>
          </motion.div>

          {/* Demo Credentials & Role Guidance */}
          <aside className="lg:col-span-5 space-y-4">
            <Card className="p-6 bg-[#101B36] text-white border-[#1E2E54] space-y-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#315EF5]/20 text-[#93C5FD]">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-white">Demo Student Credentials</h2>
                  <p className="text-[11px] text-slate-300">
                    Frontend-only mock session (not production auth)
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-white/10 bg-white/5 p-3.5 space-y-1.5 font-mono text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-400">Email:</span>
                  <span className="text-white">{demoCredentials.email}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-400">Password:</span>
                  <span className="text-white">{demoCredentials.password}</span>
                </div>
              </div>

              <Button
                type="button"
                variant="primary"
                size="sm"
                className="w-full"
                onClick={handleUseDemo}
              >
                Autofill Demo Credentials
              </Button>
            </Card>

            <Card className="p-5 space-y-2.5 text-xs text-[#475569]">
              <p className="font-semibold text-[#101B36]">Looking for something else?</p>
              <div className="flex flex-col gap-1.5">
                <Link to="/scan" className="font-medium text-[#315EF5] hover:underline">
                  → Scan a job posting publicly without signing in
                </Link>
                <Link to="/admin/login" className="font-medium text-[#315EF5] hover:underline">
                  → Go to Admin Login portal
                </Link>
              </div>
            </Card>
          </aside>
        </div>
      </section>
    </PublicLayout>
  );
}
