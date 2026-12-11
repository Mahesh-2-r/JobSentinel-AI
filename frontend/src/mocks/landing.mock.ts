import type { RiskLevel } from '@/types/analysis.types';

export interface HowItWorksStepItem {
  step: string;
  title: string;
  description: string;
}

export interface LandingFeatureItem {
  id: string;
  title: string;
  description: string;
}

export interface SafetyGuideItem {
  id: string;
  title: string;
  severity: RiskLevel;
  description: string;
  actionTip: string;
}

export interface VerificationChecklistItem {
  id: string;
  question: string;
  guidance: string;
}

export interface AboutPillarItem {
  id: string;
  label: string;
  title: string;
  description: string;
}

export const HOW_IT_WORKS_STEPS: HowItWorksStepItem[] = [
  {
    step: '01',
    title: 'Submit a Job Opportunity',
    description:
      'A job seeker provides a job description or relevant posting information.',
  },
  {
    step: '02',
    title: 'AI-Powered Analysis',
    description:
      'The Adaption-trained model and supported analysis components inspect the available information.',
  },
  {
    step: '03',
    title: 'Understand the Risk',
    description:
      'Display the analysis result, risk indicators and explanations so users can make informed decisions.',
  },
];

export const LANDING_FEATURES: LandingFeatureItem[] = [
  {
    id: 'ai-analysis',
    title: 'AI Job Description Analysis',
    description:
      'Inspects role descriptions, wording patterns, and compensation claims through the Adaption-trained model pipeline and structured heuristic checks.',
  },
  {
    id: 'pattern-detection',
    title: 'Suspicious Recruitment Pattern Detection',
    description:
      'Surfaces common warning cues such as off-platform messaging redirects, rushed onboarding pressure, and missing job responsibilities.',
  },
  {
    id: 'recruiter-signals',
    title: 'Recruiter Identity Signals',
    description:
      'Evaluates recruiter email domain patterns, free or disposable webmail usage, and domain consistency cues against stated company details.',
  },
  {
    id: 'fee-warning',
    title: 'Upfront Fee and Payment Warning',
    description:
      'Flags requests for registration charges, refundable deposits, training fees, or equipment payments before onboarding.',
  },
  {
    id: 'privacy-protection',
    title: 'Identity and Privacy Protection',
    description:
      'Highlights premature demands for government IDs, bank credentials, or sensitive documents before an employer is verified.',
  },
  {
    id: 'explainable-indicators',
    title: 'Explainable Risk Indicators',
    description:
      'Displays matched phrases and plain-language explanations for every flagged cue so users understand why risk was elevated.',
  },
];

export const SAFETY_RED_FLAGS: SafetyGuideItem[] = [
  {
    id: 'registration-fees',
    title: 'Registration fee scams',
    severity: 'High',
    description:
      'Legitimate employers never ask applicants to pay registration fees, training charges, or refundable laptop deposits via UPI, wire transfers, or gift cards.',
    actionTip: 'Decline immediately if any payment is requested at any stage of hiring.',
  },
  {
    id: 'fake-internships',
    title: 'Fake internship opportunities',
    severity: 'High',
    description:
      'Deceptive internship listings often target students with guaranteed remote offers, pay-for-certificate programs, or unverified campus forwards.',
    actionTip: 'Confirm internship openings directly on the organization’s official careers page.',
  },
  {
    id: 'identity-theft',
    title: 'Identity theft',
    severity: 'High',
    description:
      'Fraudulent forms or recruiters may ask early for Aadhaar, PAN, SSN, passport scans, or bank details to misuse personal identities.',
    actionTip: 'Never share government IDs or banking credentials before verifying the employer.',
  },
  {
    id: 'misleading-salaries',
    title: 'Misleading salary promises',
    severity: 'Medium',
    description:
      'Promises of unusually high weekly or monthly pay for 1–2 hours of simple typing or task work without interviews are common bait tactics.',
    actionTip: 'Compare offered compensation against realistic market ranges for the role.',
  },
  {
    id: 'fake-recruiter-identities',
    title: 'Fake recruiter identities',
    severity: 'Medium',
    description:
      'Impersonators may claim to hire for known firms while emailing from free webmail addresses or moving chats exclusively to WhatsApp or Telegram.',
    actionTip: 'Inspect the sender’s email domain closely and verify outreach via official channels.',
  },
];

export const VERIFICATION_CHECKLIST: VerificationChecklistItem[] = [
  {
    id: 'check-domain',
    question: 'Does the recruiter email match the company’s official domain?',
    guidance:
      'Watch out for free @gmail.com, @outlook.com, or lookalike misspelled domains claiming to represent established companies or university placement teams.',
  },
  {
    id: 'check-payment',
    question: 'Is there any upfront registration, training, or verification charge?',
    guidance:
      'Genuine employers cover onboarding expenses themselves. Any request for a deposit, software license fee, or refundable payment is a critical red flag.',
  },
  {
    id: 'check-process',
    question: 'Was an offer issued immediately without a real interview?',
    guidance:
      'Instant selection over WhatsApp, Telegram, or a short questionnaire without speaking to a technical or HR team often signals automated scam outreach.',
  },
  {
    id: 'check-data',
    question: 'Are sensitive IDs or bank details requested before signing an official offer?',
    guidance:
      'Keep Aadhaar, PAN, SSN, passport scans, and bank details private until you have independently confirmed the company and role through an official portal.',
  },
];

export const ABOUT_PILLARS: AboutPillarItem[] = [
  {
    id: 'problem',
    label: 'The Problem',
    title: 'Recruitment fraud targets applicants where they search most',
    description:
      'Students and job seekers regularly encounter misleading internships, impersonated recruiters, and upfront payment traps across public job boards and direct messages.',
  },
  {
    id: 'purpose',
    label: 'Our Purpose',
    title: 'An AI-assisted safety layer before you apply',
    description:
      'JobSentinel AI helps people pause and evaluate suspicious job opportunities objectively before sharing resumes, personal documents, or contact information.',
  },
  {
    id: 'transparency',
    label: 'Transparent Explanations',
    title: 'Clear warning signals, never black-box verdicts',
    description:
      'Every analysis surfaces the specific phrases, domain cues, and pattern indicators that raised risk, helping applicants make informed decisions rather than relying on an opaque score.',
  },
  {
    id: 'privacy',
    label: 'Applicant Privacy',
    title: 'Built to protect personal information first',
    description:
      'Public job checks run without requiring an account, encouraging applicants to inspect questionable offers before submitting sensitive identity or financial details.',
  },
];

export const CONTACT_CONFIG = {
  supportEmail: 'support@jobsentinel-ai.example',
};
