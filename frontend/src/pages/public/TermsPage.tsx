import { Link } from 'react-router-dom';
import { ArrowLeft, FileText } from 'lucide-react';
import { PublicLayout } from '@/layouts/PublicLayout';
import { Card } from '@/components/ui/card';

export function TermsPage() {
  return (
    <PublicLayout>
      <section className="site-container py-12 sm:py-16 space-y-6">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#475569] hover:text-[#101B36]"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Home
        </Link>

        <Card className="p-8 space-y-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--emerald-soft)] text-[var(--emerald)] dark:text-[#66D1B6]">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)] tracking-tight">Terms of Use</h1>
              <p className="text-xs text-[#64748B]">JobSentinel AI — Advisory &amp; Simulation Disclaimer</p>
            </div>
          </div>

          <div className="space-y-4 text-sm leading-relaxed text-[#475569]">
            <p>
              JobSentinel AI provides automated and simulated recruitment risk cues (Low, Medium, or
              High Risk) for informational purposes only. Assessments are indicative warning
              signals and never constitute legal advice or definitive proof of employer fraud or
              legitimacy.
            </p>
            <p>
              Job seekers remain responsible for independently verifying employers through official
              corporate websites, company registries, and direct official HR channels before sharing
              personal documents or accepting employment offers.
            </p>
          </div>
        </Card>
      </section>
    </PublicLayout>
  );
}
