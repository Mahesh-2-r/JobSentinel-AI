import type { RiskLevel } from '@/types/analysis.types';

export interface PreviewSample {
  id: string;
  jobTitle: string;
  companyName: string;
  recruiterEmail: string;
  salaryOffered: string;
  riskLevel: RiskLevel;
  riskScore: number;
  flaggedSignals: { label: string; reason: string; severity: RiskLevel }[];
}

export const HERO_PREVIEW_SAMPLES: PreviewSample[] = [
  {
    id: 'high-risk',
    jobTitle: 'Remote Data Entry Intern',
    companyName: 'Apex Talent Solutions (Unverified)',
    recruiterEmail: 'hr.apextalent99@gmail.com',
    salaryOffered: '₹85,000 / month · 2 hrs/day',
    riskLevel: 'High',
    riskScore: 88,
    flaggedSignals: [
      {
        label: 'Upfront Registration Fee',
        reason: 'Mentions a "refundable ₹1,499 training deposit via UPI".',
        severity: 'High',
      },
      {
        label: 'Personal Webmail Recruiter',
        reason: 'Uses @gmail.com instead of an official corporate domain.',
        severity: 'Medium',
      },
      {
        label: 'Off-Platform Onboarding',
        reason: 'Requests immediate interview and document sharing on Telegram.',
        severity: 'Medium',
      },
    ],
  },
  {
    id: 'medium-risk',
    jobTitle: 'Junior Operations Associate',
    companyName: 'Vanguard Digital Staffing',
    recruiterEmail: 'meera.recruiting@outlook.com',
    salaryOffered: 'Not Disclosed',
    riskLevel: 'Medium',
    riskScore: 48,
    flaggedSignals: [
      {
        label: 'Unverified Company Domain',
        reason: 'No official corporate website provided in the job posting.',
        severity: 'Medium',
      },
      {
        label: 'Generic Webmail Contact',
        reason: 'Recruiter outreach originates from a free Outlook address.',
        severity: 'Medium',
      },
    ],
  },
  {
    id: 'low-risk',
    jobTitle: 'Frontend Engineering Intern',
    companyName: 'Northstar FinTech Systems',
    recruiterEmail: 'careers@northstarfintech.example',
    salaryOffered: '₹30,000 / month · Stipend',
    riskLevel: 'Low',
    riskScore: 12,
    flaggedSignals: [
      {
        label: 'No Payment Demands Detected',
        reason: 'No registration, training, or equipment fees found in text.',
        severity: 'Low',
      },
      {
        label: 'Corporate Domain Consistent',
        reason: 'Recruiter email aligns with stated company website domain.',
        severity: 'Low',
      },
    ],
  },
];

export const TRUST_PILLARS = [
  {
    title: 'Identify suspicious recruitment activities',
    description:
      'Spot off-platform messaging redirects, rushed onboarding pressure, and deceptive hiring flows before sharing personal details.',
  },
  {
    title: 'Detect potentially fraudulent job opportunities',
    description:
      'Evaluate internship stipends, remote job offers, and recruiter contacts through clear risk classifications (Low, Medium, or High Risk).',
  },
  {
    title: 'Understand warning signs',
    description:
      'Inspect highlighted phrases directly inside the posting text alongside plain-English reasons explaining why each signal matters.',
  },
  {
    title: 'Make safer career decisions',
    description:
      'Combine automated demo risk cues with practical verification checklists before submitting resumes, IDs, or bank information.',
  },
];

export const LANDING_FEATURES = [
  {
    id: 'ai-detection',
    title: 'AI-Powered Job Detection',
    description:
      'Structured analysis pipeline built to evaluate job titles, descriptions, compensation claims, and recruiter metadata.',
  },
  {
    id: 'internship-id',
    title: 'Fraudulent Internship Identification',
    description:
      'Tailored for students and recent graduates facing paid certificate schemes, fake campus drives, and stipend bait.',
  },
  {
    id: 'pattern-detection',
    title: 'Suspicious Pattern Detection',
    description:
      'Flags upfront fee demands, Telegram/WhatsApp-only interviews, free webmail domains, and premature PII requests.',
  },
  {
    id: 'risk-assessment',
    title: 'Risk Assessment',
    description:
      'Categorizes postings into clear Low Risk, Medium Risk, and High Risk tiers so you know how cautiously to proceed.',
  },
  {
    id: 'explainable-results',
    title: 'Explainable Results',
    description:
      'Highlights suspicious phrases inside the original job description and explains the reasoning behind every warning.',
  },
  {
    id: 'scam-reporting',
    title: 'Scam Reporting',
    description:
      'Allows job seekers to document suspicious recruiters, fake links, and fee requests for administrative review.',
  },
];

export const HOW_IT_WORKS_STEPS = [
  {
    step: '01',
    title: 'Submit job details.',
    description:
      'Paste the job description along with company website, recruiter email, salary offered, and whether fees were requested.',
  },
  {
    step: '02',
    title: 'Analyse the opportunity.',
    description:
      'JobSentinel AI inspects language patterns, contact domains, compensation claims, and application requirements.',
  },
  {
    step: '03',
    title: 'Review the result.',
    description:
      'Inspect the Low, Medium, or High Risk classification, highlighted phrases inside the original text, and plain-language reasons.',
  },
  {
    step: '04',
    title: 'Make an informed decision.',
    description:
      'Follow verification steps, save the assessment for reference, or report suspicious recruiters to protect fellow applicants.',
  },
];

export const SAFETY_RED_FLAGS = [
  {
    title: 'Fake application fees',
    severity: 'High' as RiskLevel,
    detail:
      'Legitimate employers never ask candidates to pay registration fees, laptop security deposits, or training charges via UPI, wire transfer, or gift cards.',
  },
  {
    title: 'Unrealistic salaries',
    severity: 'High' as RiskLevel,
    detail:
      'Promises of unusually high weekly or monthly pay for 1–2 hours of daily work with zero skills or interviews are classic bait tactics.',
  },
  {
    title: 'Fake recruiter emails',
    severity: 'Medium' as RiskLevel,
    detail:
      'Be cautious when someone claiming to represent an established firm emails from @gmail.com, @yahoo.com, or lookalike misspelled domains.',
  },
  {
    title: 'Suspicious job descriptions',
    severity: 'Medium' as RiskLevel,
    detail:
      'Vague responsibilities, heavy urgency ("instant joining today"), or requests for Aadhaar/PAN/SSN/bank details upfront signal elevated risk.',
  },
  {
    title: 'Unverified companies',
    severity: 'Medium' as RiskLevel,
    detail:
      'Always confirm the company has a real corporate website, verifiable business presence, and matching openings on its official careers page.',
  },
];
