import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  Lock,
  MailWarning,
  ScanSearch,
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

const RED_FLAGS_CHECKLIST = [
  'Asking for a "refundable" registration fee, training charge, or laptop security deposit',
  'Recruiter emails sent from @gmail.com, @yahoo.com, or misspelled corporate domains',
  'Interviews conducted strictly via WhatsApp chat or Telegram without official calendar invites',
  'Guaranteed job placement or instant offer letters with zero technical screening',
  'Premature demands for Aadhaar, PAN, SSN, passport scans, or bank account/OTP details',
  'Stipends 3x–5x above industry average for 1–2 hours of simple daily tasks',
];

const EDUCATIONAL_MODULES = [
  {
    id: 'fake-recruiters',
    title: 'How to Identify Fake Recruiters',
    summary: 'Verify sender domains, LinkedIn history, and official HR channels.',
    steps: [
      'Inspect the exact email domain after the @ sign—never trust display names alone.',
      'Check whether the recruiter has an active, verifiable profile linked to the company on LinkedIn.',
      'Search the job ID directly on the company’s official Careers portal.',
    ],
  },
  {
    id: 'fake-internships',
    title: 'Warning Signs of Fake Internships',
    summary: 'Spot paid-certificate schemes and unverified virtual internship traps.',
    steps: [
      'Avoid programs that charge students to receive an "internship completion certificate".',
      'Look for clearly defined engineering/product deliverables, tech stack, and mentor interviews.',
      'Be wary of artificial countdown deadlines ("Pay within 2 hours or lose your slot").',
    ],
  },
  {
    id: 'asked-for-money',
    title: 'What To Do When Asked for Money',
    summary: 'Immediate defensive steps if a recruiter demands fees or deposits.',
    steps: [
      'Stop communication immediately—legitimate employers pay you, never the reverse.',
      'Capture screenshots of payment instructions, UPI IDs, and chat logs as evidence.',
      'Report the listing on the job platform and notify your campus placement cell or cybercrime portal.',
    ],
  },
  {
    id: 'protect-pii',
    title: 'Personal Information & Identity Protection',
    summary: 'Guard sensitive documents and banking credentials during applications.',
    steps: [
      'Never submit Aadhaar, PAN, SSN, passport scans, or bank numbers before verifying an offer.',
      'Use unique passwords and two-factor authentication on job boards and email accounts.',
      'Only upload KYC documents through authenticated corporate HR onboarding portals.',
    ],
  },
];

export function AwarenessPage() {
  const [selectedCategory, setSelectedCategory] = useState('all');

  const tabItems = [
    { id: 'all', label: 'All Scams' },
    ...SCAM_CATEGORIES_DATA.map((c) => ({
      id: c.id,
      label: c.title.split('&')[0].trim(),
    })),
  ];

  const visibleCategories =
    selectedCategory === 'all'
      ? SCAM_CATEGORIES_DATA
      : SCAM_CATEGORIES_DATA.filter((c) => c.id === selectedCategory);

  return (
    <DashboardLayout
      title="Scam Awareness Center"
      subtitle="Educational cybersecurity resource for spotting fake internships and recruitment fraud"
    >
      <div className="space-y-10">
        {/* Editorial Intro */}
        <div className="pb-6 border-b border-[#8F9FA6]/16 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl space-y-2.5">
            <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.16em] text-[#FF4D6A]">
              <AlertOctagon className="w-3.5 h-3.5" />
              <span>Recruitment Threat Intelligence</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-display font-bold text-[#F2F6F5] tracking-tight">
              Recognize Scam Red Flags Before Sharing Personal Data
            </h2>
            <p className="text-sm text-[#8F9FA6] leading-relaxed">
              Modern recruitment scams imitate real brands, forge offer letters, and exploit
              urgency. Study these patterns—and run any suspicious offer through our analyzer.
            </p>
          </div>
          <Button
            asChild
            size="lg"
            className="shrink-0 rounded-md bg-[#C8FF3D] hover:bg-[#2EF2B8] text-[#080B0E] font-semibold"
          >
            <Link to="/analyze">
              <ScanSearch className="w-4 h-4" />
              Test a Job Now
            </Link>
          </Button>
        </div>

        {/* Red Flags Checklist */}
        <div className="border border-[#F5A623]/30 rounded-lg bg-[#0E1318] p-6">
          <div className="flex items-center gap-2.5 mb-5">
            <AlertTriangle className="w-4 h-4 text-[#F5A623]" />
            <div>
              <h3 className="text-base font-display font-semibold text-[#F2F6F5]">
                Scam Red Flags Checklist
              </h3>
              <p className="text-xs text-[#8F9FA6]">
                If you encounter any of these warning signs, pause and verify independently
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 gap-x-8 border-t border-[#8F9FA6]/14">
            {RED_FLAGS_CHECKLIST.map((flag) => (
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

        {/* Common Job Scams */}
        <div className="space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-display font-semibold text-[#F2F6F5]">
                Common Job &amp; Internship Scam Patterns
              </h3>
              <p className="text-xs text-[#8F9FA6]">
                Practical examples and key indicators for each fraud category
              </p>
            </div>
            <ContinuousTabs
              tone="dark"
              tabs={tabItems}
              activeId={selectedCategory}
              onChange={setSelectedCategory}
            />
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
                      className={`px-2.5 py-0.5 rounded text-[11px] font-mono font-semibold border ${
                        cat.severity === 'Critical'
                          ? 'bg-[#FF4D6A]/14 text-[#FF4D6A] border-[#FF4D6A]/35'
                          : cat.severity === 'High'
                          ? 'bg-[#F5A623]/14 text-[#F5A623] border-[#F5A623]/35'
                          : 'bg-[#2EF2B8]/14 text-[#2EF2B8] border-[#2EF2B8]/35'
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
                    Illustrative Scam Message Example
                  </span>
                  <p className="text-xs text-[#8F9FA6] italic leading-relaxed">{cat.example}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Expandable Educational Modules */}
        <div className="space-y-4">
          <div>
            <h3 className="text-base font-display font-semibold text-[#F2F6F5]">
              Safe Job Application Guides
            </h3>
            <p className="text-xs text-[#8F9FA6] mt-0.5">
              Expand any topic to review step-by-step defensive practices
            </p>
          </div>

          <Accordion
            type="single"
            collapsible
            defaultValue="fake-recruiters"
            className="border border-[#8F9FA6]/16 rounded-lg bg-[#0E1318] divide-y divide-[#8F9FA6]/14"
          >
            {EDUCATIONAL_MODULES.map((mod) => (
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
            Rule of thumb: Legitimate companies invest in you—never pay for training, certificates,
            or equipment deposits before starting employment.
          </span>
        </div>
      </div>
    </DashboardLayout>
  );
}
