import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  ArrowRight,
  Building2,
  GraduationCap,
  Info,
  Lock,
  Mail,
  ShieldCheck,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Logo } from '@/components/common/Logo';
import { ThemeToggle } from '@/components/common/ThemeToggle';
import { FormInput } from '@/components/common/FormControls';
import { CursorSpotlightBackground } from '@/components/motion/CursorSpotlightBackground';
import { MagneticButton } from '@/components/motion/MagneticButton';
import { PageTransition } from '@/components/motion/PageTransition';
import { SculpturalVisual } from '@/components/motion/SculpturalVisual';
import { getRoleHomePath, USER_ROLES } from '@/domain/opportunity';
import { useApp } from '@/app/providers/AppProvider';

const LOGIN_PORTALS = [
  {
    id: USER_ROLES.STUDENT,
    label: 'Student / User',
    buttonLabel: 'Login as Student/User',
    icon: GraduationCap,
    demoEmail: 'aarav.mehta@university.edu',
    demoPw: 'DemoPass#2026',
    headline: 'Student & Job Seeker Sign In',
    subtitle: 'Analyze postings, save jobs, track scan history, and report recruitment fraud.',
    canRegister: true,
  },
  {
    id: USER_ROLES.RECRUITER,
    label: 'Recruiter',
    buttonLabel: 'Login as Recruiter',
    icon: Building2,
    demoEmail: 'talent@northstarfintech.com',
    demoPw: 'Recruit#2026',
    headline: 'Recruiter Portal Sign In',
    subtitle: 'Submit opportunities, track listing moderation status, and manage company info.',
    canRegister: true,
  },
  {
    id: USER_ROLES.ADMIN,
    label: 'Admin',
    buttonLabel: 'Login as Admin',
    icon: ShieldCheck,
    demoEmail: 'admin@scamshield.ai',
    demoPw: 'AdminShield#2026',
    headline: 'Administrator Sign In',
    subtitle: 'Authorized platform oversight: users, scam reports, and job listing monitoring.',
    canRegister: false,
  },
];

export function LoginPage() {
  const { signInAccount } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialPortalParam = searchParams.get('role');
  const validInitial = LOGIN_PORTALS.some((p) => p.id === initialPortalParam)
    ? initialPortalParam
    : USER_ROLES.STUDENT;

  const [selectedPortal, setSelectedPortal] = useState(validInitial);
  const currentPortal = LOGIN_PORTALS.find((p) => p.id === selectedPortal) || LOGIN_PORTALS[0];

  const [email, setEmail] = useState(currentPortal.demoEmail);
  const [password, setPassword] = useState(currentPortal.demoPw);
  const [rememberMe, setRememberMe] = useState(true);
  const [errors, setErrors] = useState({});
  const [authError, setAuthError] = useState('');

  useEffect(() => {
    const paramRole = searchParams.get('role');
    if (paramRole && LOGIN_PORTALS.some((p) => p.id === paramRole) && paramRole !== selectedPortal) {
      handleSelectPortal(paramRole);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const handleSelectPortal = (portalId) => {
    const portal = LOGIN_PORTALS.find((p) => p.id === portalId) || LOGIN_PORTALS[0];
    setSelectedPortal(portalId);
    setEmail(portal.demoEmail);
    setPassword(portal.demoPw);
    setErrors({});
    setAuthError('');
    setSearchParams({ role: portalId }, { replace: true });
  };

  const validate = () => {
    const next = {};
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      next.email = 'Please enter a valid email address.';
    }
    if (!password || password.length < 6) {
      next.password = 'Password must be at least 6 characters.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');
    if (!validate()) return;

    try {
      const verifiedUser = await signInAccount({
        email,
        password,
        expectedPortalRole: selectedPortal,
      });

      const verifiedHome = getRoleHomePath(verifiedUser.roleType);
      const fromPath = location.state?.from;
      // Only honor return-to URL if it matches verified role workspace
      const canReturn =
        fromPath &&
        ((verifiedUser.roleType === USER_ROLES.ADMIN && fromPath.startsWith('/admin')) ||
          (verifiedUser.roleType === USER_ROLES.RECRUITER && fromPath.startsWith('/recruiter')) ||
          (verifiedUser.roleType === USER_ROLES.STUDENT &&
            !fromPath.startsWith('/admin') &&
            !fromPath.startsWith('/recruiter')));

      toast.success(`Signed in as ${verifiedUser.fullName} (${verifiedUser.roleType.toUpperCase()}).`);
      navigate(canReturn ? fromPath : verifiedHome, { replace: true });
    } catch (err) {
      const msg = err.message || 'Authentication failed. Check your credentials.';
      setAuthError(msg);
      toast.error(msg);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-center items-center px-4 py-12 bg-background text-foreground relative overflow-hidden">
      <CursorSpotlightBackground />
      <div className="fixed top-4 right-4 z-20">
        <ThemeToggle showLabel />
      </div>

      <PageTransition className="w-full max-w-5xl relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <div className="hidden lg:flex lg:col-span-5 flex-col items-center text-center space-y-5 p-7 rounded-xl border border-border bg-card/85">
          <SculpturalVisual className="w-52 h-52" />
          <div className="space-y-2">
            <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--brand-primary)]">
              Role-Verified Access Control
            </span>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Select your portal on the right. After credential verification, ScamShield checks your
              authoritative account role and routes you exclusively to your authorized dashboard.
            </p>
          </div>
          <div className="w-full pt-3 border-t border-border text-left space-y-1.5 text-[11px] font-mono text-muted-foreground">
            <p className="text-foreground">Demo Credentials:</p>
            <p>Student: aarav.mehta@university.edu / DemoPass#2026</p>
            <p>Recruiter: talent@northstarfintech.com / Recruit#2026</p>
            <p>Admin: admin@scamshield.ai / AdminShield#2026</p>
          </div>
        </div>

        <div className="lg:col-span-7 w-full max-w-lg mx-auto space-y-6">
          <div className="text-center lg:text-left">
            <Link to="/" className="inline-block">
              <Logo size="lg" />
            </Link>
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={selectedPortal}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
              >
                <h1 className="text-2xl font-display font-bold text-foreground mt-5">
                  {currentPortal.headline}
                </h1>
                <p className="text-sm text-muted-foreground mt-1">{currentPortal.subtitle}</p>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* 3 Distinct Login Experiences */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5" role="tablist" aria-label="Login type selector">
            {LOGIN_PORTALS.map((portal) => {
              const Icon = portal.icon;
              const isSelected = portal.id === selectedPortal;
              return (
                <button
                  key={portal.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => handleSelectPortal(portal.id)}
                  className={`relative flex items-center justify-center sm:justify-start gap-2 px-3.5 py-2.5 rounded-lg border text-xs font-medium transition-colors ${
                    isSelected
                      ? 'border-[var(--brand-primary)] text-[var(--brand-primary)]'
                      : 'bg-card border-border text-muted-foreground hover:text-foreground hover:border-[var(--border-strong)]'
                  }`}
                >
                  {isSelected && (
                    <motion.span
                      layoutId="login-portal-active"
                      transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                      className="absolute inset-0 rounded-lg bg-secondary z-0"
                    />
                  )}
                  <Icon className="relative z-10 w-4 h-4 shrink-0" />
                  <span className="relative z-10 truncate">{portal.buttonLabel}</span>
                </button>
              );
            })}
          </div>

          <div className="border border-border bg-card shadow-[var(--shadow-card)] rounded-xl p-6 sm:p-7 space-y-5">
            <AnimatePresence mode="wait" initial={false}>
              {authError ? (
                <motion.div
                  key="auth-error"
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.16 }}
                >
                  <Alert className="bg-[var(--risk-high-bg)] border-[var(--risk-high-border)] text-[var(--risk-high)]">
                    <AlertCircle className="w-4 h-4 text-[var(--risk-high)]" />
                    <AlertDescription className="text-xs text-foreground">{authError}</AlertDescription>
                  </Alert>
                </motion.div>
              ) : (
                <motion.div
                  key={`portal-info-${selectedPortal}`}
                  initial={{ opacity: 0, y: -3 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -3 }}
                  transition={{ duration: 0.16 }}
                >
                  <Alert className="bg-secondary border-[var(--brand-primary)]/30 text-foreground">
                    <Info className="w-4 h-4 text-[var(--brand-primary)]" />
                    <AlertDescription className="text-xs text-muted-foreground">
                      {selectedPortal === USER_ROLES.ADMIN
                        ? 'Admin Portal: Accounts are provisioned by administrators only. Public registration is disabled.'
                        : `Demo credentials pre-filled for ${currentPortal.label}: ${currentPortal.demoEmail}`}
                    </AlertDescription>
                  </Alert>
                </motion.div>
              )}
            </AnimatePresence>

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <FormInput
                id="login-email"
                label="Email Address"
                type="email"
                icon={Mail}
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                error={errors.email}
                required
              />

              <FormInput
                id="login-password"
                label="Password"
                type="password"
                icon={Lock}
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                error={errors.password}
                required
              />

              <div className="flex items-center justify-between text-xs">
                <label className="inline-flex items-center gap-2 text-muted-foreground cursor-pointer select-none">
                  <Checkbox
                    checked={rememberMe}
                    onCheckedChange={(checked) => setRememberMe(Boolean(checked))}
                  />
                  <span>Remember me</span>
                </label>

                <Link to="/forgot-password" className="text-[var(--brand-primary)] hover:underline font-medium">
                  Forgot password?
                </Link>
              </div>

              <MagneticButton className="w-full" strength={0.14}>
                <Button
                  type="submit"
                  size="lg"
                  className="w-full rounded-md bg-[var(--cta-bg)] hover:bg-[var(--cta-hover)] text-[var(--cta-text)] font-semibold"
                >
                  {currentPortal.buttonLabel}
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </MagneticButton>
            </form>
          </div>

          {currentPortal.canRegister ? (
            <p className="text-center text-sm text-muted-foreground">
              New {currentPortal.label}?{' '}
              <Link
                to={`/register?role=${selectedPortal}`}
                className="text-[var(--brand-primary)] hover:underline font-semibold"
              >
                Register as {currentPortal.label}
              </Link>
            </p>
          ) : (
            <p className="text-center text-xs text-muted-foreground">
              Administrator registration is restricted. Authorized admins must sign in with
              provisioned credentials.
            </p>
          )}
        </div>
      </PageTransition>
    </div>
  );
}
