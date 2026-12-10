import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  ArrowRight,
  Building2,
  GraduationCap,
  Info,
  Lock,
  Mail,
  User,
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
import { getRoleHomePath, USER_ROLES } from '@/domain/opportunity';
import { useApp } from '@/app/providers/AppProvider';

export function RegisterPage() {
  const { registerAccount } = useApp();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  // Admin registration is strictly disallowed publicly
  const initialParam = searchParams.get('role');
  const [roleType, setRoleType] = useState(
    initialParam === USER_ROLES.RECRUITER ? USER_ROLES.RECRUITER : USER_ROLES.STUDENT
  );

  const [fullName, setFullName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [errors, setErrors] = useState({});
  const [regError, setRegError] = useState('');

  useEffect(() => {
    const param = searchParams.get('role');
    if (param === USER_ROLES.RECRUITER || param === USER_ROLES.STUDENT) {
      setRoleType(param);
    }
  }, [searchParams]);

  const switchRole = (nextRole) => {
    setRoleType(nextRole);
    setErrors({});
    setRegError('');
    setSearchParams({ role: nextRole }, { replace: true });
  };

  const isRecruiter = roleType === USER_ROLES.RECRUITER;

  const validate = () => {
    const next = {};
    if (!fullName.trim() || fullName.trim().length < 2) {
      next.fullName = isRecruiter
        ? 'Please enter the recruiter name.'
        : 'Please enter your full name.';
    }
    if (isRecruiter && (!companyName.trim() || companyName.trim().length < 2)) {
      next.companyName = 'Please enter your company name.';
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      next.email = isRecruiter
        ? 'Please enter a valid official email address.'
        : 'Please enter a valid email address.';
    }
    if (!password || password.length < 8) {
      next.password = 'Password must be at least 8 characters long.';
    }
    if (confirmPassword !== password) {
      next.confirmPassword = 'Passwords do not match.';
    }
    if (!acceptTerms) {
      next.acceptTerms = 'Please accept the terms to register your workspace.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setRegError('');
    if (!validate()) return;

    try {
      const created = await registerAccount({
        roleType,
        fullName: fullName.trim(),
        companyName: isRecruiter ? companyName.trim() : undefined,
        email: email.trim(),
        password,
      });
      toast.success(
        `${isRecruiter ? 'Recruiter' : 'Student'} account created! Opening your dashboard.`
      );
      navigate(getRoleHomePath(created.roleType), { replace: true });
    } catch (err) {
      const msg = err.message || 'Unable to create account.';
      setRegError(msg);
      toast.error(msg);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-center items-center px-4 py-12 bg-background text-foreground relative overflow-hidden">
      <CursorSpotlightBackground />
      <div className="fixed top-4 right-4 z-20">
        <ThemeToggle showLabel />
      </div>

      <PageTransition className="w-full max-w-md relative z-10 space-y-6">
        <div className="text-center">
          <Link to="/" className="inline-block">
            <Logo size="lg" />
          </Link>
          <h1 className="text-2xl font-display font-bold text-foreground mt-5">
            {isRecruiter ? 'Recruiter Registration' : 'Student / User Registration'}
          </h1>
          <p className="text-sm text-muted-foreground mt-1.5">
            {isRecruiter
              ? 'Register your hiring profile to submit and manage job listings'
              : 'Start with a private workspace for AI fraud scanning and saved jobs'}
          </p>
        </div>

        {/* Public registration limited strictly to Student & Recruiter */}
        <div className="grid grid-cols-2 gap-2.5" role="tablist" aria-label="Registration role">
          <button
            type="button"
            role="tab"
            aria-selected={!isRecruiter}
            onClick={() => switchRole(USER_ROLES.STUDENT)}
            className={`relative flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg border text-xs font-medium transition-colors ${
              !isRecruiter
                ? 'border-[var(--brand-primary)] text-[var(--brand-primary)]'
                : 'bg-card border-border text-muted-foreground hover:text-foreground'
            }`}
          >
            {!isRecruiter && (
              <motion.span
                layoutId="register-role-active"
                transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                className="absolute inset-0 rounded-lg bg-secondary z-0"
              />
            )}
            <GraduationCap className="relative z-10 w-4 h-4 shrink-0" />
            <span className="relative z-10">Student / User</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={isRecruiter}
            onClick={() => switchRole(USER_ROLES.RECRUITER)}
            className={`relative flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg border text-xs font-medium transition-colors ${
              isRecruiter
                ? 'border-[var(--brand-primary)] text-[var(--brand-primary)]'
                : 'bg-card border-border text-muted-foreground hover:text-foreground'
            }`}
          >
            {isRecruiter && (
              <motion.span
                layoutId="register-role-active"
                transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                className="absolute inset-0 rounded-lg bg-secondary z-0"
              />
            )}
            <Building2 className="relative z-10 w-4 h-4 shrink-0" />
            <span className="relative z-10">Recruiter</span>
          </button>
        </div>

        <div className="border border-border bg-card shadow-[var(--shadow-card)] rounded-xl p-6 sm:p-7 space-y-5">
          {regError ? (
            <Alert className="bg-[var(--risk-high-bg)] border-[var(--risk-high-border)] text-[var(--risk-high)]">
              <AlertCircle className="w-4 h-4 text-[var(--risk-high)]" />
              <AlertDescription className="text-xs text-foreground">{regError}</AlertDescription>
            </Alert>
          ) : (
            <Alert className="bg-secondary border-[var(--brand-primary)]/30 text-foreground">
              <Info className="w-4 h-4 text-[var(--brand-primary)]" />
              <AlertDescription className="text-xs text-muted-foreground">
                Registration automatically assigns the{' '}
                <strong className="text-foreground">{isRecruiter ? 'Recruiter' : 'Student'}</strong>{' '}
                role. Admin accounts cannot be self-registered.
              </AlertDescription>
            </Alert>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <FormInput
              id="reg-name"
              label={isRecruiter ? 'Recruiter Name' : 'Full Name'}
              icon={User}
              placeholder={isRecruiter ? 'Ananya Verma' : 'Aarav Mehta'}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              error={errors.fullName}
              required
            />

            <AnimatePresence initial={false}>
              {isRecruiter && (
                <motion.div
                  key="recruiter-company-field"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                  className="overflow-hidden"
                >
                  <FormInput
                    id="reg-company"
                    label="Company Name"
                    icon={Building2}
                    placeholder="Northstar FinTech Labs"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    error={errors.companyName}
                    required
                  />
                </motion.div>
              )}
            </AnimatePresence>

            <FormInput
              id="reg-email"
              label={isRecruiter ? 'Official Email' : 'Email Address'}
              type="email"
              icon={Mail}
              placeholder={isRecruiter ? 'careers@company.com' : 'you@university.edu'}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              error={errors.email}
              required
            />

            <FormInput
              id="reg-password"
              label="Password"
              type="password"
              icon={Lock}
              placeholder="Minimum 8 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              error={errors.password}
              required
            />

            <FormInput
              id="reg-confirm"
              label="Confirm Password"
              type="password"
              icon={Lock}
              placeholder="Re-enter password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              error={errors.confirmPassword}
              required
            />

            <div>
              <label className="flex items-start gap-2.5 text-xs text-muted-foreground cursor-pointer select-none">
                <Checkbox
                  checked={acceptTerms}
                  onCheckedChange={(checked) => setAcceptTerms(Boolean(checked))}
                  className="mt-0.5"
                />
                <span>
                  I understand ScamShield AI provides indicative risk assessments and cannot
                  guarantee external verification.
                </span>
              </label>
              {errors.acceptTerms && (
                <p className="text-xs text-[var(--risk-high)] mt-1.5">{errors.acceptTerms}</p>
              )}
            </div>

            <MagneticButton className="w-full" strength={0.14}>
              <Button
                type="submit"
                size="lg"
                className="w-full rounded-md bg-[var(--cta-bg)] hover:bg-[var(--cta-hover)] text-[var(--cta-text)] font-semibold"
              >
                Create {isRecruiter ? 'Recruiter' : 'Student'} Account
                <ArrowRight className="w-4 h-4" />
              </Button>
            </MagneticButton>
          </form>
        </div>

        <p className="text-center text-sm text-muted-foreground">
          Already have an account?{' '}
          <Link to={`/login?role=${roleType}`} className="text-[var(--brand-primary)] hover:underline font-semibold">
            Sign in
          </Link>
        </p>
      </PageTransition>
    </div>
  );
}
