import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Info, Mail } from 'lucide-react';
import toast from 'react-hot-toast';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Logo } from '../../components/shared/Logo';
import { FormInput } from '../../components/shared/FormControls';
import { CursorSpotlightBackground } from '../../components/motion/CursorSpotlightBackground';
import { PageTransition } from '../../components/motion/PageTransition';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('Please enter a valid email address.');
      return;
    }
    setError('');
    setSent(true);
    toast.success('Simulated password reset preview generated.');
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
            Reset your password
          </h1>
          <p className="text-sm text-[#8F9FA6] mt-1.5">
            Enter your email to simulate a password recovery request
          </p>
        </div>

        <div className="border border-[#8F9FA6]/18 bg-[#0E1318] rounded-xl p-6 sm:p-7 space-y-5">
          {sent ? (
            <div className="text-center space-y-4 py-2">
              <div className="w-12 h-12 rounded-lg bg-[#2EF2B8]/14 border border-[#2EF2B8]/35 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6 text-[#2EF2B8]" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-[#F2F6F5]">Reset Preview Ready</h2>
                <p className="text-xs text-[#8F9FA6] mt-1.5 leading-relaxed">
                  In production with FastAPI email services, a recovery link would be dispatched to{' '}
                  <span className="font-semibold text-[#F2F6F5]">{email}</span>.
                </p>
              </div>
              <Button
                asChild
                className="w-full rounded-md bg-[#C8FF3D] hover:bg-[#2EF2B8] text-[#080B0E] font-semibold"
              >
                <Link to="/login">Return to Sign In</Link>
              </Button>
            </div>
          ) : (
            <>
              <Alert className="bg-[#141B22] border-[#2EF2B8]/30 text-[#F2F6F5]">
                <Info className="w-4 h-4 text-[#2EF2B8]" />
                <AlertDescription className="text-xs text-[#8F9FA6]">
                  Demo UI: no real emails are sent without a connected backend service.
                </AlertDescription>
              </Alert>

              <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                <FormInput
                  id="forgot-email"
                  label="Registered Email Address"
                  type="email"
                  icon={Mail}
                  placeholder="you@university.edu"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  error={error}
                  required
                />

                <Button
                  type="submit"
                  size="lg"
                  className="w-full rounded-md bg-[#C8FF3D] hover:bg-[#2EF2B8] text-[#080B0E] font-semibold"
                >
                  Send Recovery Preview
                </Button>
              </form>
            </>
          )}
        </div>

        <div className="text-center">
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-sm text-[#8F9FA6] hover:text-[#2EF2B8] hover:underline"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Sign In
          </Link>
        </div>
      </PageTransition>
    </div>
  );
}
