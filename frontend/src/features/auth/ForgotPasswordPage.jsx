import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Info, Mail } from 'lucide-react';
import toast from 'react-hot-toast';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Logo } from '@/components/common/Logo';
import { ThemeToggle } from '@/components/common/ThemeToggle';
import { FormInput } from '@/components/common/FormControls';
import { CursorSpotlightBackground } from '@/components/motion/CursorSpotlightBackground';
import { PageTransition } from '@/components/motion/PageTransition';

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
            Reset your password
          </h1>
          <p className="text-sm text-muted-foreground mt-1.5">
            Enter your email to simulate a password recovery request
          </p>
        </div>

        <div className="border border-border bg-card rounded-xl p-6 sm:p-7 space-y-5">
          {sent ? (
            <div className="text-center space-y-4 py-2">
              <div className="w-12 h-12 rounded-lg bg-[var(--brand-primary)]/14 border border-[var(--brand-primary)]/35 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6 text-[var(--brand-primary)]" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-foreground">Reset Preview Ready</h2>
                <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">
                  In production with FastAPI email services, a recovery link would be dispatched to{' '}
                  <span className="font-semibold text-foreground">{email}</span>.
                </p>
              </div>
              <Button
                asChild
                className="w-full rounded-md bg-[var(--cta-bg)] hover:bg-[var(--cta-hover)] text-[var(--cta-text)] font-semibold"
              >
                <Link to="/login">Return to Sign In</Link>
              </Button>
            </div>
          ) : (
            <>
              <Alert className="bg-secondary border-[var(--brand-primary)]/30 text-foreground">
                <Info className="w-4 h-4 text-[var(--brand-primary)]" />
                <AlertDescription className="text-xs text-muted-foreground">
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
                  className="w-full rounded-md bg-[var(--cta-bg)] hover:bg-[var(--cta-hover)] text-[var(--cta-text)] font-semibold"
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
            className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-[var(--brand-primary)] hover:underline"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Sign In
          </Link>
        </div>
      </PageTransition>
    </div>
  );
}
