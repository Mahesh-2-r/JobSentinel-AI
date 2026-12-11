import { Link } from 'react-router-dom';
import { ArrowLeft, Clock, ShieldCheck } from 'lucide-react';
import { PublicLayout } from '@/layouts/PublicLayout';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

interface ComingSoonPageProps {
  title: string;
  phaseLabel: string;
  description: string;
  variant?: 'public' | 'job_seeker' | 'admin';
}

export function ComingSoonPage({
  title,
  phaseLabel,
  description,
  variant = 'public',
}: ComingSoonPageProps) {
  const isDashboard = variant === 'job_seeker' || variant === 'admin';

  const card = (
    <section
      className={
        isDashboard
          ? 'mx-auto max-w-2xl py-8'
          : 'mx-auto max-w-3xl px-4 py-20 sm:px-6 lg:px-8'
      }
    >
      <Card className="p-8 sm:p-10 text-center space-y-6">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--emerald-soft)] border border-[var(--status-low-border)] text-[var(--emerald)] dark:text-[#66D1B6]">
          <Clock className="w-7 h-7" />
        </div>

        <div className="space-y-2">
          <Badge variant="primary" className="font-mono">
            {phaseLabel}
          </Badge>
          <h1 className="text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">{title}</h1>
          <p className="mx-auto max-w-lg text-sm leading-relaxed text-[var(--text-secondary)]">
            {description}
          </p>
        </div>

        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-bg)] p-4 text-xs text-[var(--text-secondary)] flex items-center justify-center gap-2">
          <ShieldCheck className="w-4 h-4 text-[var(--emerald)] dark:text-[#66D1B6] shrink-0" />
          <span>
            This module is marked as Coming soon and reserved for future backend expansion.
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Button asChild variant="primary">
            <Link
              to={
                variant === 'admin'
                  ? '/admin/dashboard'
                  : variant === 'job_seeker'
                  ? '/job-seeker/dashboard'
                  : '/'
              }
            >
              <ArrowLeft className="w-4 h-4" />
              {isDashboard ? 'Back to Overview' : 'Back to Home'}
            </Link>
          </Button>
        </div>
      </Card>
    </section>
  );

  if (variant === 'admin') {
    return (
      <DashboardLayout role="admin" title={title} subtitle={phaseLabel}>
        {card}
      </DashboardLayout>
    );
  }

  if (variant === 'job_seeker') {
    return (
      <DashboardLayout role="job_seeker" title={title} subtitle={phaseLabel}>
        {card}
      </DashboardLayout>
    );
  }

  return <PublicLayout>{card}</PublicLayout>;
}
