import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Info, Lock, Mail, User } from 'lucide-react';
import toast from 'react-hot-toast';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Logo } from '../../components/shared/Logo';
import { FormInput } from '../../components/shared/FormControls';
import { CursorSpotlightBackground } from '../../components/motion/CursorSpotlightBackground';
import { MagneticButton } from '../../components/motion/MagneticButton';
import { PageTransition } from '../../components/motion/PageTransition';
import { useApp } from '../../context/AppContext';

export function RegisterPage() {
  const { signInDemo } = useApp();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [errors, setErrors] = useState({});

  const validate = () => {
    const next = {};
    if (!fullName.trim() || fullName.trim().length < 2) {
      next.fullName = 'Please enter your full name.';
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      next.email = 'Please enter a valid email address.';
    }
    if (!password || password.length < 8) {
      next.password = 'Password must be at least 8 characters long.';
    }
    if (confirmPassword !== password) {
      next.confirmPassword = 'Passwords do not match.';
    }
    if (!acceptTerms) {
      next.acceptTerms = 'Please acknowledge the terms to create a demo workspace.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;
    signInDemo({ fullName: fullName.trim(), email: email.trim() });
    toast.success('Demo profile created! Redirecting to dashboard.');
    navigate('/dashboard');
  };

  return (
    <div className="min-h-screen flex flex-col justify-center items-center px-4 py-12 bg-[#080B0E] text-[#F2F6F5] relative overflow-hidden">
      <CursorSpotlightBackground />

      <PageTransition className="w-full max-w-md relative z-10 space-y-6">
        <div className="text-center">
          <Link to="/" className="inline-block">
            <Logo size="lg" />
          </Link>
          <h1 className="text-2xl font-display font-bold text-[#F2F6F5] mt-5">
            Create your ScamShield account
          </h1>
          <p className="text-sm text-[#8F9FA6] mt-1.5">
            Evaluate job and internship postings safely
          </p>
        </div>

        <div className="border border-[#8F9FA6]/18 bg-[#0E1318] rounded-xl p-6 sm:p-7 space-y-5">
          <Alert className="bg-[#141B22] border-[#2EF2B8]/30 text-[#F2F6F5]">
            <Info className="w-4 h-4 text-[#2EF2B8]" />
            <AlertDescription className="text-xs text-[#8F9FA6]">
              Demo Registration: profile details are saved locally in your browser without a live
              auth backend.
            </AlertDescription>
          </Alert>

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <FormInput
              id="reg-name"
              label="Full Name"
              icon={User}
              placeholder="Aarav Mehta"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              error={errors.fullName}
              required
            />

            <FormInput
              id="reg-email"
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
              <label className="flex items-start gap-2.5 text-xs text-[#8F9FA6] cursor-pointer select-none">
                <Checkbox
                  checked={acceptTerms}
                  onCheckedChange={(checked) => setAcceptTerms(Boolean(checked))}
                  className="mt-0.5"
                />
                <span>
                  I understand ScamShield AI provides indicative risk assessments and does not
                  guarantee employer legitimacy.
                </span>
              </label>
              {errors.acceptTerms && (
                <p className="text-xs text-[#FF4D6A] mt-1.5">{errors.acceptTerms}</p>
              )}
            </div>

            <MagneticButton className="w-full" strength={0.14}>
              <Button
                type="submit"
                size="lg"
                className="w-full rounded-md bg-[#C8FF3D] hover:bg-[#2EF2B8] text-[#080B0E] font-semibold"
              >
                Create Account
                <ArrowRight className="w-4 h-4" />
              </Button>
            </MagneticButton>
          </form>
        </div>

        <p className="text-center text-sm text-[#8F9FA6]">
          Already have an account?{' '}
          <Link to="/login" className="text-[#2EF2B8] hover:underline font-semibold">
            Sign in
          </Link>
        </p>
      </PageTransition>
    </div>
  );
}
