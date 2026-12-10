import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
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
import { Logo } from '../../components/shared/Logo';
import { FormInput } from '../../components/shared/FormControls';
import { CursorSpotlightBackground } from '../../components/motion/CursorSpotlightBackground';
import { MagneticButton } from '../../components/motion/MagneticButton';
import { PageTransition } from '../../components/motion/PageTransition';
import { SculpturalVisual } from '../../components/motion/SculpturalVisual';
import { getRoleHomePath, USER_ROLES } from '../../models/opportunity';
import { useApp } from '../../context/AppContext';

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
    <div className="min-h-screen flex flex-col justify-center items-center px-4 py-12 bg-[#080B0E] text-[#F2F6F5] relative overflow-hidden">
      <CursorSpotlightBackground />

      <PageTransition className="w-full max-w-5xl relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <div className="hidden lg:flex lg:col-span-5 flex-col items-center text-center space-y-5 p-7 rounded-xl border border-[#8F9FA6]/16 bg-[#0E1318]/85">
          <SculpturalVisual className="w-52 h-52" />
          <div className="space-y-2">
            <span className="text-[11px] font-mono uppercase tracking-wider text-[#2EF2B8]">
              Role-Verified Access Control
            </span>
            <p className="text-xs text-[#8F9FA6] leading-relaxed">
              Select your portal on the right. After credential verification, ScamShield checks your
              authoritative account role and routes you exclusively to your authorized dashboard.
            </p>
          </div>
          <div className="w-full pt-3 border-t border-[#8F9FA6]/14 text-left space-y-1.5 text-[11px] font-mono text-[#8F9FA6]">
            <p className="text-[#F2F6F5]">Demo Credentials:</p>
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
            <h1 className="text-2xl font-display font-bold text-[#F2F6F5] mt-5">
              {currentPortal.headline}
            </h1>
            <p className="text-sm text-[#8F9FA6] mt-1">{currentPortal.subtitle}</p>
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
                  className={`flex items-center justify-center sm:justify-start gap-2 px-3.5 py-2.5 rounded-lg border text-xs font-medium transition-colors ${
                    isSelected
                      ? 'bg-[#141B22] border-[#2EF2B8] text-[#2EF2B8]'
                      : 'bg-[#0E1318] border-[#8F9FA6]/18 text-[#8F9FA6] hover:text-[#F2F6F5] hover:border-[#8F9FA6]/35'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{portal.buttonLabel}</span>
                </button>
              );
            })}
          </div>

          <div className="border border-[#8F9FA6]/18 bg-[#0E1318] rounded-xl p-6 sm:p-7 space-y-5">
            {authError ? (
              <Alert className="bg-[#FF4D6A]/12 border-[#FF4D6A]/40 text-[#FF4D6A]">
                <AlertCircle className="w-4 h-4 text-[#FF4D6A]" />
                <AlertDescription className="text-xs text-[#F2F6F5]">{authError}</AlertDescription>
              </Alert>
            ) : (
              <Alert className="bg-[#141B22] border-[#2EF2B8]/30 text-[#F2F6F5]">
                <Info className="w-4 h-4 text-[#2EF2B8]" />
                <AlertDescription className="text-xs text-[#8F9FA6]">
                  {selectedPortal === USER_ROLES.ADMIN
                    ? 'Admin Portal: Accounts are provisioned by administrators only. Public registration is disabled.'
                    : `Demo credentials pre-filled for ${currentPortal.label}: ${currentPortal.demoEmail}`}
                </AlertDescription>
              </Alert>
            )}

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
                <label className="inline-flex items-center gap-2 text-[#8F9FA6] cursor-pointer select-none">
                  <Checkbox
                    checked={rememberMe}
                    onCheckedChange={(checked) => setRememberMe(Boolean(checked))}
                  />
                  <span>Remember me</span>
                </label>

                <Link to="/forgot-password" className="text-[#2EF2B8] hover:underline font-medium">
                  Forgot password?
                </Link>
              </div>

              <MagneticButton className="w-full" strength={0.14}>
                <Button
                  type="submit"
                  size="lg"
                  className="w-full rounded-md bg-[#C8FF3D] hover:bg-[#2EF2B8] text-[#080B0E] font-semibold"
                >
                  {currentPortal.buttonLabel}
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </MagneticButton>
            </form>
          </div>

          {currentPortal.canRegister ? (
            <p className="text-center text-sm text-[#8F9FA6]">
              New {currentPortal.label}?{' '}
              <Link
                to={`/register?role=${selectedPortal}`}
                className="text-[#2EF2B8] hover:underline font-semibold"
              >
                Register as {currentPortal.label}
              </Link>
            </p>
          ) : (
            <p className="text-center text-xs text-[#8F9FA6]">
              Administrator registration is restricted. Authorized admins must sign in with
              provisioned credentials.
            </p>
          )}
        </div>
      </PageTransition>
    </div>
  );
}
