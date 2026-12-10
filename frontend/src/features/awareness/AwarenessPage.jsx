import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  Lock,
  MailWarning,
  ScanSearch,
  Search,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { ContinuousTabs } from '@/components/common/continuous-tabs';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { SCAM_CATEGORIES_DATA } from '@/domain/mockData';

const JOB_DESCRIPTION_RED_FLAGS = [
  'Asking for a "refundable" registration fee, training charge, or laptop security deposit',
  'Recruiter emails sent from @gmail.com, @yahoo.com, or misspelled corporate domains',
  'Interviews conducted strictly via WhatsApp chat or Telegram without official calendar invites',
  'Guaranteed job placement or instant offer letters with zero technical screening',
  'Premature demands for Aadhaar, PAN, SSN, passport scans, or bank account/OTP details',
  'Stipends 3x–5x above industry average for 1–2 hours of simple daily tasks',
  'Vague responsibilities copied from generic templates paired with urgent 2-hour deadlines',
  'Unverified or shortened application URLs instead of an official HTTPS careers page',
];

const SAFETY_PLAYBOOKS = [
  {
    id: 'verify-recruiter',
    title: 'How to Verify a Recruiter',
    summary: 'Confirm sender domain ownership, LinkedIn presence, and corporate careers records.',
    steps: [
      'Inspect the exact email domain after the @ sign—never rely on display names or logos alone.',
      'Search the recruiter on LinkedIn to verify consistent employment history at the company.',
      'Cross-check the job ID directly on the company’s official Careers portal rather than clicking shortened links.',
      'Request an official calendar invite from a corporate email domain before any interview.',
    ],
  },
  {
    id: 'spot-fake-websites',
    title: 'How to Spot Fake Company Websites',
    summary: 'Identify cloned portals, lookalike typosquatted domains, and insecure forms.',
    steps: [
      'Look closely at spelling (e.g., "-careers-hr.com" vs the official corporate root domain).',
      'Verify HTTPS padlock certificates and check whether Terms, Privacy, and About pages contain real company details.',
      'Avoid submitting personal files on free third-party forms linked from cold messages.',
    ],
  },
  {
    id: 'protect-pii',
    title: 'How to Protect Personal Information',
    summary: 'Safeguard national IDs, banking details, and login credentials while job hunting.',
    steps: [
      'Never submit Aadhaar, PAN, SSN, passport scans, or bank account numbers before verifying an offer.',
      'Never share OTPs, UPI PINs, or card CVVs for "salary account verification".',
      'Use unique passwords and two-factor authentication on job boards and email accounts.',
      'Upload onboarding KYC documents only through authenticated corporate HR portals.',
    ],
  },
  {
    id: 'asked-for-money',
    title: 'What To Do If Asked for Advance Fees',
    summary: 'Immediate defensive actions when a recruiter demands payment or deposits.',
    steps: [
      'Stop communication immediately—legitimate employers pay you, never the reverse.',
      'Capture screenshots of payment instructions, UPI IDs, and chat logs as evidence.',
      'Document the posting inside ScamShield AI’s Report a Scam tool and alert your campus placement cell.',
    ],
  },
];

export function AwarenessPage() {
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const tabItems = [
    { id: 'all', label: 'All Topics' },
    { id: 'Critical', label: 'Critical Risk' },
    { id: 'High', label: 'High Risk' },
  ];

  const visibleCategories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return SCAM_CATEGORIES_DATA.filter((c) => {
      const matchesTab = selectedCategory === 'all' || c.severity === selectedCategory;
      const matchesSearch =
        !q ||
        c.title.toLowerCase().includes(q) ||
        c.summary.toLowerCase().includes(q) ||
        c.redFlags.some((r) => r.toLowerCase().includes(q));
      return matchesTab && matchesSearch;
    });
  }, [selectedCategory, searchQuery]);

  return (
    <DashboardLayout
      title="Safety Guide"
      subtitle="Practical cybersecurity guide for identifying recruitment scams and protecting your identity"
    >
      <div className="space-y-10">
        {/* Editorial Intro */}
        <div className="pb-6 border-b border-[#8F9FA6]/16 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl space-y-2.5">
            <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.16em] text-[#FF4D6A]">
              <AlertOctagon className="w-3.5 h-3.5" />
              <span>Job Scam Awareness Hub</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-display font-bold text-[#F2F6F5] tracking-tight">
              Recognize Red Flags Before Sharing Personal Information
            </h2>
            <p className="text-sm text-[#8F9FA6] leading-relaxed">
              Learn how fake job offers, advance payment demands, interview traps, fake agencies,
              and lookalike websites operate—plus step-by-step ways to verify recruiters safely.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Button
              asChild
              className="rounded-md bg-[#C8FF3D] hover:bg-[#2EF2B8] text-[#080B0E] font-semibold"
            >
              <Link to="/analyze">
                <ScanSearch className="w-4 h-4" />
                Check a Job
              </Link>
            </Button>
            <Button
              asChild
              variant="outline"
              className="rounded-md border-[#8F9FA6]/25 bg-[#0E1318] text-[#F2F6F5] hover:bg-[#141B22]"
            >
              <Link to="/report">Report a Scam</Link>
            </Button>
          </div>
        </div>

        {/* Red Flags in Job Descriptions */}
        <div className="border border-[#F5A623]/30 rounded-lg bg-[#0E1318] p-6">
          <div className="flex items-center gap-2.5 mb-5">
            <AlertTriangle className="w-4 h-4 text-[#F5A623]" />
            <div>
              <h3 className="text-base font-display font-semibold text-[#F2F6F5]">
                Red Flags in Job Descriptions
              </h3>
              <p className="text-xs text-[#8F9FA6]">
                If you spot any of these patterns in a job post or outreach message, pause and verify
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 gap-x-8 border-t border-[#8F9FA6]/14">
            {JOB_DESCRIPTION_RED_FLAGS.map((flag) => (
              <div
                key={flag}
                className="flex items-start gap-2.5 py-3.5 border-b border-[#8F9FA6]/12 text-xs sm:text-sm text-[#F2F6F5]"
              >
                <MailWarning className="w-4 h-4 text-[#F5A623] shrink-0 mt-0.5" />
                <span>{flag}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Common Job Scam Types & Practical Examples */}
        <div className="space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-display font-semibold text-[#F2F6F5]">
                Scam Types &amp; Practical Examples
              </h3>
              <p className="text-xs text-[#8F9FA6]">
                Covers fake offers, advance fees, fake agencies, interviews, emails, websites, WFH &amp; identity theft
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="relative w-56">
                <Search className="w-3.5 h-3.5 text-[#8F9FA6] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search safety topics..."
                  className="w-full h-9 pl-8 pr-3 rounded-md bg-[#0E1318] border border-[#8F9FA6]/22 text-xs text-[#F2F6F5] placeholder:text-[#586972] focus:outline-none focus:border-[#2EF2B8]"
                />
              </div>
              <ContinuousTabs
                tone="dark"
                tabs={tabItems}
                activeId={selectedCategory}
                onChange={setSelectedCategory}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 border border-[#8F9FA6]/16 rounded-lg bg-[#0E1318] overflow-hidden">
            {visibleCategories.map((cat) => (
              <div
                key={cat.id}
                className="p-6 border-b border-r border-[#8F9FA6]/14 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-base font-semibold text-[#F2F6F5]">{cat.title}</h4>
                    <span
                      className={`px-2.5 py-0.5 rounded text-[11px] font-mono font-semibold border shrink-0 ${
                        cat.severity === 'Critical'
                          ? 'bg-[#FF4D6A]/14 text-[#FF4D6A] border-[#FF4D6A]/35'
                          : 'bg-[#F5A623]/14 text-[#F5A623] border-[#F5A623]/35'
                      }`}
                    >
                      {cat.severity} Risk
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-[#8F9FA6] leading-relaxed">{cat.summary}</p>
                  <ul className="space-y-1.5 pt-1">
                    {cat.redFlags.map((rf) => (
                      <li key={rf} className="flex items-start gap-2 text-xs text-[#8F9FA6]">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#FF4D6A] mt-1.5 shrink-0" />
                        <span>{rf}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="border-l-2 border-[#2EF2B8]/55 pl-3.5 py-1">
                  <span className="block text-[10px] font-mono uppercase tracking-wider text-[#586972] mb-1">
                    Real-World Scam Example
                  </span>
                  <p className="text-xs text-[#8F9FA6] italic leading-relaxed">{cat.example}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Verification & Personal Protection Playbooks */}
        <div className="space-y-4">
          <div>
            <h3 className="text-base font-display font-semibold text-[#F2F6F5]">
              Verification &amp; Identity Protection Checklists
            </h3>
            <p className="text-xs text-[#8F9FA6] mt-0.5">
              Expand any playbook for actionable steps to verify recruiters and protect personal data
            </p>
          </div>

          <Accordion
            type="single"
            collapsible
            defaultValue="verify-recruiter"
            className="border border-[#8F9FA6]/16 rounded-lg bg-[#0E1318] divide-y divide-[#8F9FA6]/14"
          >
            {SAFETY_PLAYBOOKS.map((mod) => (
              <AccordionItem key={mod.id} value={mod.id} className="border-none px-5">
                <AccordionTrigger className="hover:no-underline py-4 text-left">
                  <div>
                    <p className="text-sm font-semibold text-[#F2F6F5]">{mod.title}</p>
                    <p className="text-xs text-[#8F9FA6] font-normal mt-0.5">{mod.summary}</p>
                  </div>
                </AccordionTrigger>
                <AccordionContent className="pb-4 pt-1">
                  <ul className="space-y-2">
                    {mod.steps.map((step) => (
                      <li
                        key={step}
                        className="flex items-start gap-2.5 text-xs text-[#8F9FA6] leading-relaxed"
                      >
                        <CheckCircle2 className="w-4 h-4 text-[#2EF2B8] shrink-0 mt-0.5" />
                        <span>{step}</span>
                      </li>
                    ))}
                  </ul>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>

        <div className="flex items-center gap-2.5 p-4 rounded-lg bg-[#0E1318] border border-[#2EF2B8]/30 text-xs text-[#F2F6F5]">
          <Lock className="w-4 h-4 text-[#2EF2B8] shrink-0" />
          <span>
            Golden rule: Legitimate employers invest in onboarding you—never pay for training,
            certificates, registration portals, or laptop deposits before starting employment.
          </span>
        </div>
      </div>
    </DashboardLayout>
  );
}
