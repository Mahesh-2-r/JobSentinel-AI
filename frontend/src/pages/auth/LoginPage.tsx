import { useRef, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  Info,
  LogIn,
  ShieldCheck,
  User,
  UserPlus,
} from 'lucide-react';
import { MotionConfig, motion, useReducedMotion } from 'motion/react';
import { toast } from 'sonner';
import { Logo } from '@/components/common/Logo';
import { ThemeToggle } from '@/components/common/ThemeToggle';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { ShimmerButton } from '@/components/watermelon/shimmer-button';
import { useAuth } from '@/context/AuthContext';

function GoogleLogoIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4 shrink-0">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.55-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.39 3.62v3.01h3.87c2.26-2.08 3.56-5.15 3.56-8.66Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.96-1.07 7.95-2.91l-3.87-3.01c-1.07.72-2.44 1.15-4.08 1.15-3.14 0-5.8-2.12-6.75-4.97H1.25v3.1A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.25 14.26A7.2 7.2 0 0 1 4.87 12c0-.79.14-1.55.38-2.26V6.64H1.25A12 12 0 0 0 0 12c0 1.94.46 3.77 1.25 5.36l4-3.1Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.77c1.76 0 3.34.61 4.59 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.25 6.64l4 3.1C6.2 6.89 8.86 4.77 12 4.77Z"
      />
    </svg>
  );
}

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const prefersReduced = useReducedMotion();
  const { signIn, demoCredentials, demoAdminCredentials } = useAuth();

  const routeState = (location.state || {}) as {
    from?: string;
    registeredEmail?: string;
    registrationSuccess?: boolean;
  };

  const emailRef = useRef<HTMLInputElement | null>(null);
  const passwordRef = useRef<HTMLInputElement | null>(null);

  const [email, setEmail] = useState(routeState.registeredEmail || '');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [formError, setFormError] = useState('');
  const [demoNotice, setDemoNotice] = useState('');
  const [forgotNotice, setForgotNotice] = useState(false);
  const [oauthNotice, setOauthNotice] = useState(false);
  const [companyNotice, setCompanyNotice] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleFillDemo = (target: 'user' | 'admin') => {
    const creds = target === 'admin' ? demoAdminCredentials : demoCredentials;
    setEmailError('');
    setPasswordError('');
    setFormError('');
    setForgotNotice(false);
    setOauthNotice(false);

    if (!creds.email || !creds.password) {
      const unavailableMsg =
        target === 'admin'
          ? 'Demo Admin account credentials have not been configured.'
          : 'Demo User account credentials have not been configured.';
      setDemoNotice('');
      setFormError(unavailableMsg);
      toast.error(unavailableMsg);
      return;
    }

    setEmail(creds.email);
    setPassword(creds.password);
    const label = target === 'admin' ? 'Demo Admin' : 'Demo User (Job Seeker)';
    const msg = `${label} credentials filled (${creds.email}). Click Sign In to continue.`;
    setDemoNotice(msg);
    toast.info(`${label} credentials filled.`);
  };

  const handleGoogleClick = () => {
    setOauthNotice(true);
    toast.warning('Google Sign-In is not configured in this environment.');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setEmailError('');
    setPasswordError('');
    setFormError('');
    setForgotNotice(false);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      const msg = 'Please enter a valid email address.';
      setEmailError(msg);
      setFormError(msg);
      toast.error(msg);
      emailRef.current?.focus();
      return;
    }

    if (!password) {
      const msg = 'Please enter your password.';
      setPasswordError(msg);
      setFormError(msg);
      toast.error(msg);
      passwordRef.current?.focus();
      return;
    }

    setSubmitting(true);
    try {
      const nextSession = await signIn({ email: trimmedEmail, password, rememberMe });
      if (nextSession.role === 'admin') {
        toast.success('Signed in to Admin Dashboard.');
        const target =
          routeState.from && routeState.from.startsWith('/admin')
            ? routeState.from
            : '/admin/dashboard';
        navigate(target, { replace: true });
      } else {
        toast.success('Signed in to Job Seeker Dashboard.');
        const target =
          routeState.from && routeState.from.startsWith('/job-seeker')
            ? routeState.from
            : '/job-seeker/dashboard';
        navigate(target, { replace: true });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to sign in.';
      setFormError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen flex flex-col bg-[var(--surface-bg)] text-[var(--text-primary)] overflow-x-clip safe-area-inset-bottom">
        {/* Top Bar: Logo upper-left, Theme + Back to Home upper-right */}
        <header className="w-full border-b border-white/15 bg-[var(--navy)]/95 text-white backdrop-blur-md safe-area-inset-top">
          <div className="site-container flex h-[var(--navbar-height)] items-center justify-between gap-2 sm:gap-4">
            <Link
              to="/"
              className="shrink-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#66D1B6] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--navy)]"
            >
              <Logo size="sm" inverted className="sm:hidden" />
              <Logo size="md" inverted className="hidden sm:inline-flex" />
            </Link>

            <div className="flex items-center gap-2 shrink-0">
              <ThemeToggle onNavy />
              <Link
                to="/"
                className="btn-ripple inline-flex min-h-11 sm:min-h-10 items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3 sm:px-3.5 py-2 text-xs sm:text-sm font-semibold text-white transition-colors hover:bg-white/18 hover:border-white/35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#66D1B6]"
              >
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                <span className="hidden sm:inline">Back to Home</span>
              </Link>
            </div>
          </div>
        </header>

        {/* Centered Login Card */}
        <main className="flex-1 flex items-center justify-center px-4 py-10 sm:px-6 sm:py-14">
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={prefersReduced ? { duration: 0 } : { duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="w-full max-w-[540px]"
          >
            <Card className="rounded-2xl border-[var(--border-subtle)] bg-[var(--surface-card)] p-6 sm:p-9 shadow-[var(--shadow-elevated)] space-y-6">
              <div className="space-y-2 text-center sm:text-left">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--emerald)] dark:text-[#66D1B6]">
                  Job Seeker Portal
                </p>
                <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)]">
                  Welcome Back
                </h1>
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                  Sign in to your JobSentinel AI account and make safer career decisions.
                </p>
              </div>

              {routeState.registrationSuccess && (
                <div className="flex items-start gap-2.5 rounded-xl border border-[#ABEFC6] bg-[#ECFDF3] p-3.5 text-xs text-[#065F46] dark:border-[#4ADE80]/35 dark:bg-[#16A36A]/15 dark:text-[#6EE7B7]">
                  <CheckCircle2 className="w-4 h-4 text-[#16A36A] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    Registration complete. Sign in below with your new Job Seeker account.
                  </span>
                </div>
              )}

              {demoNotice && (
                <div
                  role="status"
                  aria-live="polite"
                  className="flex items-start gap-2.5 rounded-xl border border-[#CCFBF1] bg-[#F0FDFA] p-3.5 text-xs text-[#0F766E] dark:border-[#14B8A6]/35 dark:bg-[#14B8A6]/15 dark:text-[#2DD4BF]"
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{demoNotice}</span>
                </div>
              )}

              {formError && (
                <div
                  id="login-form-error"
                  role="alert"
                  className="flex items-start gap-2.5 rounded-xl border border-[#FECDCA] bg-[#FEF3F2] p-3.5 text-xs text-[#B42318] dark:border-[#F87171]/35 dark:bg-[#E5484D]/15 dark:text-[#FCA5A5]"
                >
                  <AlertCircle className="w-4 h-4 text-[#E5484D] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{formError}</span>
                </div>
              )}

              {forgotNotice && (
                <div className="flex items-start gap-2.5 rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] p-3.5 text-xs text-[#1E40AF] dark:border-[#3B82F6]/35 dark:bg-[#2563EB]/15 dark:text-[#93C5FD]">
                  <Info className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    Password reset requires a configured backend email service. In this local demo
                    mode, use your registered password or fill credentials via Demo Access below.
                  </span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                <div className="space-y-1.5">
                  <label
                    htmlFor="login-email"
                    className="block text-xs font-semibold text-[var(--text-primary)]"
                  >
                    Email Address
                  </label>
                  <Input
                    ref={emailRef}
                    id="login-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    autoCorrect="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    enterKeyHint="next"
                    required
                    aria-invalid={Boolean(emailError)}
                    aria-describedby={emailError ? 'login-email-error' : undefined}
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (emailError) setEmailError('');
                      if (formError) setFormError('');
                    }}
                    placeholder="you@example.com"
                  />
                  {emailError && (
                    <p id="login-email-error" className="text-xs font-medium text-[#E5484D]">
                      {emailError}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="login-password"
                    className="block text-xs font-semibold text-[var(--text-primary)]"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <Input
                      ref={passwordRef}
                      id="login-password"
                      name="password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      enterKeyHint="done"
                      required
                      aria-invalid={Boolean(passwordError)}
                      aria-describedby={passwordError ? 'login-password-error' : undefined}
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (passwordError) setPasswordError('');
                        if (formError) setFormError('');
                      }}
                      placeholder="Enter your password"
                      className="pr-11"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-pressed={showPassword}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 inline-flex h-9 w-9 items-center justify-center rounded-md text-[#64748B] hover:text-[#111827] dark:hover:text-[#F8FAFC] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" aria-hidden="true" />
                      ) : (
                        <Eye className="w-4 h-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                  {passwordError && (
                    <p id="login-password-error" className="text-xs font-medium text-[#E5484D]">
                      {passwordError}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                  <div className="inline-flex items-center gap-2">
                    <input
                      id="login-remember"
                      name="rememberMe"
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="h-4 w-4 rounded border-[var(--border-strong)] accent-[var(--emerald)] cursor-pointer"
                    />
                    <label
                      htmlFor="login-remember"
                      className="text-xs font-medium text-[#475569] dark:text-[#CBD5E1] cursor-pointer select-none"
                    >
                      Remember me
                    </label>
                  </div>

                  <button
                    type="button"
                    onClick={() => setForgotNotice((prev) => !prev)}
                    className="link-underline text-xs font-semibold text-[var(--emerald)] dark:text-[#66D1B6] cursor-pointer"
                  >
                    Forgot password?
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-2.5 pt-2 sm:grid-cols-2">
                  <ShimmerButton
                    type="submit"
                    variant="primary"
                    className="w-full"
                    disabled={submitting}
                  >
                    <LogIn className="w-4 h-4" aria-hidden="true" />
                    <span>{submitting ? 'Signing In...' : 'Sign In'}</span>
                  </ShimmerButton>

                  <Button asChild variant="secondary" size="lg" className="w-full min-h-11">
                    <Link to="/register">
                      <UserPlus className="w-4 h-4" aria-hidden="true" />
                      <span>Create Account</span>
                    </Link>
                  </Button>
                </div>
              </form>

              {/* Google Sign-In Section */}
              <div className="space-y-3">
                <div className="relative flex items-center py-0.5">
                  <div className="flex-grow border-t border-[#E2E8F0] dark:border-[#1E293B]" />
                  <span className="mx-3 shrink text-[11px] font-medium uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
                    Or continue with
                  </span>
                  <div className="flex-grow border-t border-[#E2E8F0] dark:border-[#1E293B]" />
                </div>

                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  className="w-full min-h-11"
                  onClick={handleGoogleClick}
                >
                  <GoogleLogoIcon />
                  <span>Continue with Google</span>
                </Button>

                {oauthNotice && (
                  <div
                    role="status"
                    aria-live="polite"
                    className="flex items-start gap-2 rounded-xl border border-[#FEDF89] bg-[#FFFAEB] p-3 text-xs text-[#92400E] dark:border-[#FBBF24]/35 dark:bg-[#F2A93B]/15 dark:text-[#FCD34D]"
                  >
                    <Info className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>
                      Google Sign-In is currently unavailable because FastAPI Google OAuth is not
                      configured in this environment. Use email and password or Demo Access below.
                    </span>
                  </div>
                )}
              </div>

              {/* Compact Demo Access Section */}
              <div className="border-t border-[#E2E8F0] pt-5 dark:border-[#1E293B] space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#64748B] dark:text-[#94A3B8]">
                    DEMO ACCESS
                  </p>
                  <span className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                    Local demo accounts
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <Button
                    type="button"
                    variant="secondary"
                    size="md"
                    onClick={() => handleFillDemo('user')}
                    className="w-full min-h-11 px-3 text-xs sm:text-sm"
                  >
                    <User className="w-4 h-4 text-[var(--emerald)] dark:text-[#66D1B6] shrink-0" aria-hidden="true" />
                    <span>Demo User</span>
                  </Button>

                  <Button
                    type="button"
                    variant="secondary"
                    size="md"
                    onClick={() => handleFillDemo('admin')}
                    className="w-full min-h-11 px-3 text-xs sm:text-sm"
                  >
                    <ShieldCheck className="w-4 h-4 text-[var(--navy)] dark:text-white shrink-0" aria-hidden="true" />
                    <span>Demo Admin</span>
                  </Button>
                </div>
              </div>

              {/* Unobtrusive Company Account Role Status Disclosure */}
              <div className="pt-1 text-center">
                <button
                  type="button"
                  onClick={() => setCompanyNotice((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B] hover:text-[#111827] dark:text-[#94A3B8] dark:hover:text-[#F8FAFC] cursor-pointer"
                >
                  <Building2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Signing in with a Company account?</span>
                </button>

                {companyNotice && (
                  <p className="mt-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-left text-xs leading-relaxed text-[#64748B] dark:border-[#1E293B] dark:bg-[#0F172A] dark:text-[#94A3B8]">
                    Company onboarding and backend authentication routes are not yet configured in
                    this local environment. Only Job Seeker and Admin local demo portals are
                    currently active.
                  </p>
                )}
              </div>
            </Card>
          </motion.div>
        </main>
      </div>
    </MotionConfig>
  );
}
