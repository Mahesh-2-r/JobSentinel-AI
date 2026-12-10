import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Info, Lock, Mail } from 'lucide-react';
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
import { useApp } from '../../context/AppContext';

export function LoginPage() {
  const { signInDemo } = useApp();
  const navigate = useNavigate();

  const [email, setEmail] = useState('aarav.mehta@university.edu');
  const [password, setPassword] = useState('DemoPass#2026');
  const [rememberMe, setRememberMe] = useState(true);
  const [errors, setErrors] = useState({});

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

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;
    signInDemo({ email });
    toast.success('Signed into ScamShield AI Demo Workspace.');
    navigate('/dashboard');
  };

  const handleGooglePreview = () => {
    toast(
      'Google Sign-In is a visual UI preview only. No OAuth backend is connected in this prototype.',
      { icon: 'ℹ️' }
    );
  };

  return (
    <div className="min-h-screen flex flex-col justify-center items-center px-4 py-12 bg-[#080B0E] text-[#F2F6F5] relative overflow-hidden">
      <CursorSpotlightBackground />

      <PageTransition className="w-full max-w-4xl relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <div className="hidden lg:flex lg:col-span-5 flex-col items-center text-center space-y-5 p-6 rounded-xl border border-[#8F9FA6]/16 bg-[#0E1318]/80">
          <SculpturalVisual className="w-56 h-56" />
          <div className="space-y-1.5">
            <span className="text-[11px] font-mono uppercase tracking-wider text-[#2EF2B8]">
              Signal Verification Console
            </span>
            <p className="text-xs text-[#8F9FA6] leading-relaxed">
              Your First Line of Defense Against Recruitment Fraud. Inspect postings with explainable indicators before applying.
            </p>
          </div>
        </div>

        <div className="lg:col-span-7 w-full max-w-md mx-auto space-y-6">
          <div className="text-center lg:text-left">
            <Link to="/" className="inline-block">
              <Logo size="lg" />
            </Link>
            <h1 className="text-2xl font-display font-bold text-[#F2F6F5] mt-5">
              Sign in to ScamShield AI
            </h1>
            <p className="text-sm text-[#8F9FA6] mt-1.5">
              Access your saved opportunity reports and intelligence console
            </p>
          </div>

          <div className="border border-[#8F9FA6]/18 bg-[#0E1318] rounded-xl p-6 sm:p-7 space-y-5">
            <Alert className="bg-[#141B22] border-[#2EF2B8]/30 text-[#F2F6F5]">
              <Info className="w-4 h-4 text-[#2EF2B8]" />
              <AlertDescription className="text-xs text-[#8F9FA6]">
                Frontend Demo Mode: credentials are pre-filled locally. Real authentication requires
                backend integration.
              </AlertDescription>
            </Alert>

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <FormInput
                id="login-email"
                label="Email Address"
                type="email"
                icon={Mail}
                placeholder="you@university.edu"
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
                  Sign In
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </MagneticButton>
            </form>

            <div className="relative flex items-center py-1">
              <div className="flex-grow border-t border-[#8F9FA6]/16" />
              <span className="px-3 text-[11px] uppercase tracking-wider text-[#586972]">
                Or continue with
              </span>
              <div className="flex-grow border-t border-[#8F9FA6]/16" />
            </div>

            <Button
              type="button"
              variant="outline"
              onClick={handleGooglePreview}
              className="w-full h-10 rounded-md bg-[#080B0E] hover:bg-[#141B22] border-[#8F9FA6]/25 text-[#F2F6F5]"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#EA4335"
                  d="M12 10.2v3.9h5.5c-.2 1.3-1.5 3.8-5.5 3.8-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.9 1.5l2.7-2.6C16.9 3.2 14.7 2.2 12 2.2 6.6 2.2 2.2 6.6 2.2 12s4.4 9.8 9.8 9.8c5.7 0 9.4-4 9.4-9.6 0-.6-.1-1.1-.2-2H12z"
                />
              </svg>
              <span>Google Sign-In (UI Preview)</span>
            </Button>
          </div>

          <p className="text-center text-sm text-[#8F9FA6]">
            Don&apos;t have an account?{' '}
            <Link to="/register" className="text-[#2EF2B8] hover:underline font-semibold">
              Create an account
            </Link>
          </p>
        </div>
      </PageTransition>
    </div>
  );
}
