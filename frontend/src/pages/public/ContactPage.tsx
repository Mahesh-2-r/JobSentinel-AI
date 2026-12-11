import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Mail, MessageSquare, Shield } from 'lucide-react';
import { toast } from 'sonner';
import { PublicLayout } from '@/layouts/PublicLayout';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

export function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || message.trim().length < 10) {
      const errMsg =
        'Please enter your name, a valid email address, and a message (min 10 characters).';
      setError(errMsg);
      toast.error(errMsg);
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      const errMsg = 'Please enter a valid email address.';
      setError(errMsg);
      toast.error(errMsg);
      return;
    }
    setError('');
    setSubmitted(true);
    setName('');
    setEmail('');
    setMessage('');
    toast.success('Inquiry recorded (demo mode).');
  };

  return (
    <PublicLayout>
      <section className="site-container py-12 sm:py-16">
        <div className="mb-8 space-y-3">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#475569] hover:text-[#101B36]"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Home
          </Link>
          <div className="flex items-center gap-2">
            <Badge variant="primary">Contact &amp; Support</Badge>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[var(--text-primary)] tracking-tight">Contact JobSentinel AI</h1>
          <p className="text-sm text-[#475569] max-w-2xl">
            Questions about recruitment fraud patterns, campus awareness initiatives, or demo
            capabilities? Send us a message below.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
          <Card className="md:col-span-7 p-6 sm:p-8">
            {submitted ? (
              <div className="py-8 text-center space-y-4">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#ECFDF3] border border-[#ABEFC6] text-[#16A36A]">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <h2 className="text-lg font-bold text-[#101B36]">Inquiry Recorded (Demo Mode)</h2>
                <p className="text-sm text-[#475569]">
                  Thank you for reaching out. In this frontend-only phase, contact messages are
                  simulated locally without external email delivery.
                </p>
                <Button variant="secondary" onClick={() => setSubmitted(false)}>
                  Send Another Message
                </Button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label htmlFor="contact-name" className="block text-xs font-semibold text-[#101B36] mb-1.5">
                    Full Name
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Enter your name"
                    className="w-full min-h-11 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-card)] px-3.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--cool-gray)] focus:outline-none focus:ring-2 focus:ring-[var(--emerald)]/25 focus:border-[var(--emerald)]"
                  />
                </div>
                <div>
                  <label htmlFor="contact-email" className="block text-xs font-semibold text-[#101B36] mb-1.5">
                    Email Address
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@university.edu"
                    className="w-full min-h-11 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-card)] px-3.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--cool-gray)] focus:outline-none focus:ring-2 focus:ring-[var(--emerald)]/25 focus:border-[var(--emerald)]"
                  />
                </div>
                <div>
                  <label htmlFor="contact-msg" className="block text-xs font-semibold text-[#101B36] mb-1.5">
                    Message
                  </label>
                  <textarea
                    id="contact-msg"
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Share your feedback or question..."
                    className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--surface-card)] p-3.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--cool-gray)] focus:outline-none focus:ring-2 focus:ring-[var(--emerald)]/25 focus:border-[var(--emerald)]"
                  />
                </div>
                {error && (
                  <p className="rounded-lg border border-[#FECDCA] bg-[#FEF3F2] px-3 py-2 text-xs text-[#E5484D]">
                    {error}
                  </p>
                )}
                <Button type="submit" variant="primary">
                  <MessageSquare className="w-4 h-4" />
                  Send Message
                </Button>
              </form>
            )}
          </Card>

          <div className="md:col-span-5 space-y-4">
            <Card className="p-6 space-y-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--emerald-soft)] text-[var(--emerald)] dark:text-[#66D1B6]">
                <Mail className="w-5 h-5" />
              </div>
              <h2 className="text-base font-bold text-[#101B36]">General Inquiries</h2>
              <p className="text-sm text-[#475569]">
                Reach the JobSentinel AI team for academic demos, guidance, or product questions.
              </p>
              <p className="font-mono text-xs text-[var(--emerald)] dark:text-[#66D1B6]">support@jobsentinel-ai.example</p>
            </Card>

            <Card className="p-6 space-y-3 bg-[var(--navy)] text-white border-white/15">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--emerald)]/25 text-[#66D1B6]">
                <Shield className="w-5 h-5" />
              </div>
              <h2 className="text-base font-bold text-white">Safety Reminder</h2>
              <p className="text-sm text-slate-300 leading-relaxed">
                If a recruiter asks you for an application fee, refundable deposit, or bank OTP,
                cease communication immediately and verify the role on the employer&apos;s official
                website.
              </p>
            </Card>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
