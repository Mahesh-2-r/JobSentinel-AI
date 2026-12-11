import { useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowLeft, CheckCircle2, Eye, EyeOff, UserPlus } from 'lucide-react';
import { motion } from 'motion/react';
import { toast } from 'sonner';
import { PublicLayout } from '@/layouts/PublicLayout';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/context/AuthContext';

interface StrengthResult {
  score: number;
  label: string;
  barColor: string;
  checks: { label: string; met: boolean }[];
}

function evaluatePasswordStrength(password: string): StrengthResult {
  const checks = [
    { label: 'At least 8 characters', met: password.length >= 8 },
    { label: 'Contains uppercase letter', met: /[A-Z]/.test(password) },
    { label: 'Contains number', met: /\d/.test(password) },
    { label: 'Contains special character', met: /[^A-Za-z0-9]/.test(password) },
  ];
  const score = checks.filter((c) => c.met).length;

  if (!password) {
    return { score: 0, label: 'Enter password', barColor: '#CBD5E1', checks };
  }
  if (score <= 1) {
    return { score: 1, label: 'Weak', barColor: '#E5484D', checks };
  }
  if (score === 2) {
    return { score: 2, label: 'Fair', barColor: '#F2A93B', checks };
  }
  if (score === 3) {
    return { score: 3, label: 'Good', barColor: '#315EF5', checks };
  }
  return { score: 4, label: 'Strong', barColor: '#16A36A', checks };
}

export function RegisterPage() {
  const navigate = useNavigate();
  const { registerJobSeeker } = useAuth();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const strength = useMemo(() => evaluatePasswordStrength(password), [password]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (fullName.trim().length < 2) {
      setError('Please enter your full name (at least 2 characters).');
      return;
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const profile = await registerJobSeeker({ fullName, email, password, confirmPassword });
      toast.success('Job Seeker account created! You can now sign in.');
      navigate('/login', {
        replace: true,
        state: { registeredEmail: profile.email, registrationSuccess: true },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to register account.';
      setError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PublicLayout>
      <section className="mx-auto max-w-xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="mb-6">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#475569] hover:text-[#101B36]"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Home
          </Link>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
        >
          <Card className="p-6 sm:p-8 space-y-6">
            <div className="space-y-2">
              <Badge variant="primary">Job Seeker Registration</Badge>
              <h1 className="font-display text-2xl font-extrabold text-[var(--text-primary)] sm:text-3xl tracking-tight">
                Create Your Job Seeker Account
              </h1>
              <p className="text-sm text-[#475569]">
                Register a local demo account to manage scan history and report suspicious jobs.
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
                <label htmlFor="reg-name" className="block text-xs font-semibold text-[#101B36]">
                  Full Name
                </label>
                <input
                  id="reg-name"
                  type="text"
                  autoComplete="name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Priya Sharma"
                  className="min-h-11 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--surface-card)] px-3.5 text-base sm:text-sm text-[var(--text-primary)] placeholder:text-[var(--cool-gray)] focus:border-[var(--emerald)] focus:outline-none focus:ring-2 focus:ring-[var(--emerald)]/22"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="reg-email" className="block text-xs font-semibold text-[#101B36]">
                  Email Address
                </label>
                <input
                  id="reg-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="alex@example.com"
                  className="min-h-11 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--surface-card)] px-3.5 text-base sm:text-sm text-[var(--text-primary)] placeholder:text-[var(--cool-gray)] focus:border-[var(--emerald)] focus:outline-none focus:ring-2 focus:ring-[var(--emerald)]/22"
                />
              </div>

              <div className="space-y-2">
                <label htmlFor="reg-password" className="block text-xs font-semibold text-[#101B36]">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="reg-password"
                    type={showPass ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Create a strong password"
                    className="min-h-11 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--surface-card)] pl-3.5 pr-11 text-base sm:text-sm text-[var(--text-primary)] placeholder:text-[var(--cool-gray)] focus:border-[var(--emerald)] focus:outline-none focus:ring-2 focus:ring-[var(--emerald)]/22"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((p) => !p)}
                    aria-label={showPass ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#64748B] hover:text-[#101B36] cursor-pointer"
                  >
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                {/* Password Strength Meter */}
                <div className="space-y-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-bg)] p-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#64748B]">Password strength</span>
                    <span
                      className="font-mono font-semibold"
                      style={{ color: strength.score === 0 ? '#64748B' : strength.barColor }}
                    >
                      {strength.label}
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {[1, 2, 3, 4].map((step) => (
                      <div
                        key={step}
                        className="h-1.5 rounded-full transition-colors"
                        style={{
                          backgroundColor:
                            strength.score >= step ? strength.barColor : '#E2E8F0',
                        }}
                      />
                    ))}
                  </div>
                  <div className="grid grid-cols-1 gap-1 pt-1 sm:grid-cols-2">
                    {strength.checks.map((chk) => (
                      <span
                        key={chk.label}
                        className={`inline-flex items-center gap-1.5 text-[11px] ${
                          chk.met ? 'text-[#16A36A] font-medium' : 'text-[#64748B]'
                        }`}
                      >
                        <CheckCircle2 className="w-3 h-3 shrink-0" />
                        {chk.label}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="reg-confirm" className="block text-xs font-semibold text-[#101B36]">
                  Confirm Password
                </label>
                <div className="relative">
                  <input
                    id="reg-confirm"
                    type={showConfirm ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter your password"
                    className="min-h-11 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--surface-card)] pl-3.5 pr-11 text-base sm:text-sm text-[var(--text-primary)] placeholder:text-[var(--cool-gray)] focus:border-[var(--emerald)] focus:outline-none focus:ring-2 focus:ring-[var(--emerald)]/22"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm((p) => !p)}
                    aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#64748B] hover:text-[#101B36] cursor-pointer"
                  >
                    {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <Button
                type="submit"
                variant="primary"
                size="lg"
                className="w-full"
                disabled={submitting}
              >
                <UserPlus className="w-4 h-4" />
                {submitting ? 'Creating Account...' : 'Create Job Seeker Account'}
              </Button>
            </form>

            <p className="text-center text-xs text-[#64748B]">
              Already have an account?{' '}
              <Link to="/login" className="font-semibold text-[var(--emerald)] dark:text-[#66D1B6] hover:underline">
                Sign in here
              </Link>
            </p>
          </Card>
        </motion.div>
      </section>
    </PublicLayout>
  );
}
