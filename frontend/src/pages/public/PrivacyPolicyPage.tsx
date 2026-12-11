import { Link } from 'react-router-dom';
import { ArrowLeft, Shield } from 'lucide-react';
import { PublicLayout } from '@/layouts/PublicLayout';
import { Card } from '@/components/ui/card';

export function PrivacyPolicyPage() {
  return (
    <PublicLayout>
      <section className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8 space-y-6">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#475569] hover:text-[#101B36]"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Home
        </Link>

        <Card className="p-8 space-y-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#EEF3FF] text-[#315EF5]">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-[#101B36]">Privacy Policy</h1>
              <p className="text-xs text-[#64748B]">JobSentinel AI — Frontend Demonstration Notice</p>
            </div>
          </div>

          <div className="space-y-4 text-sm leading-relaxed text-[#475569]">
            <p>
              JobSentinel AI currently runs as an independent frontend demonstration using local
              mock data and simulated risk evaluation. Do not submit confidential government IDs,
              banking credentials, or private passwords into any demonstration form.
            </p>
            <p>
              Any simulated scans or demo workspace entries are kept inside your browser session
              and are not transmitted to third-party advertising networks.
            </p>
            <p>
              When backend and AI model APIs are connected in later integration stages, data
              handling policies will reflect server storage and encryption safeguards configured by
              the deployment administrator.
            </p>
          </div>
        </Card>
      </section>
    </PublicLayout>
  );
}
