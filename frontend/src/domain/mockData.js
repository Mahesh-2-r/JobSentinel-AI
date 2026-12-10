import { evaluateOpportunityRisk } from '@/features/analyze/services/scoringEngine';

/**
 * Hero Sample Job explicitly featured in the interactive AI threat-analysis preview
 */
export const HERO_SAMPLE_JOB = {
  jobTitle: 'Frontend Developer Intern',
  jobType: 'Internship',
  companyName: 'NovaTech Solutions',
  companyWebsite: '',
  jobLocation: 'Remote',
  workMode: 'Remote',
  recruiterName: 'HR Talent Desk',
  recruiterEmail: 'hr.novatech.careers@gmail.com',
  recruiterContact: 'Telegram @novatech_hr',
  recruitmentPlatform: 'WhatsApp / Telegram',
  applicationUrl: 'https://bit.ly/novatech-intern-fasttrack',
  salaryAmount: '90,000 INR',
  paymentFrequency: 'Monthly',
  experienceRequired: 'No experience required',
  workHours: '2 hrs/day',
  jobDescription:
    'Urgent hiring for Frontend Developer Intern! Direct joining with no technical interview and 100% job guarantee after 4 weeks. Limited slots remaining.',
  applicationRequirements:
    'Submit resume and refundable registration fee of Rs. 1,499 via UPI for training portal setup.',
  additionalNotes: 'Contact via Telegram after fee receipt.',
};

export const DEMO_OPPORTUNITY_PRESETS = {
  highRisk: {
    label: 'High-Risk Internship Scam (NovaTech)',
    data: { ...HERO_SAMPLE_JOB },
  },
  mediumRisk: {
    label: 'Medium-Risk Ambiguous Posting',
    data: {
      jobTitle: 'Junior Data Analyst — Contract',
      jobType: 'Full-time',
      companyName: 'Vanguard Metrics Consulting',
      companyWebsite: '',
      jobLocation: 'Bengaluru / Remote',
      workMode: 'Hybrid',
      recruiterName: 'Meera Nair',
      recruiterEmail: 'meera.recruiting@outlook.com',
      recruiterContact: '',
      recruitmentPlatform: 'LinkedIn',
      applicationUrl: 'https://bit.ly/vanguard-analyst-apply',
      salaryAmount: '',
      paymentFrequency: 'Monthly',
      experienceRequired: '0-1 years',
      workHours: '40 hrs/week',
      jobDescription:
        'Looking for motivated fresh graduates to join our analytics team. Urgent hiring for immediate project onboarding with limited slots available. Responsibilities include spreadsheet reporting, basic SQL queries, and client dashboards.',
      applicationRequirements: 'Updated resume and portfolio link.',
      additionalNotes: 'Initial screening on WhatsApp call before technical round.',
    },
  },
  lowRisk: {
    label: 'Low-Risk Standard Role',
    data: {
      jobTitle: 'Frontend Engineering Intern (React & TypeScript)',
      jobType: 'Internship',
      companyName: 'Northstar FinTech Labs',
      companyWebsite: 'https://northstarfintech.example.com',
      jobLocation: 'Hyderabad, India',
      workMode: 'Hybrid',
      recruiterName: 'Ananya Verma',
      recruiterEmail: 'ananya.verma@northstarfintech.example.com',
      recruiterContact: '',
      recruitmentPlatform: 'Company Career Page',
      applicationUrl: 'https://northstarfintech.example.com/careers/frontend-intern',
      salaryAmount: '30,000 INR',
      paymentFrequency: 'Monthly',
      experienceRequired: 'Pursuing B.Tech / CS Degree',
      workHours: '40 hrs/week',
      jobDescription:
        'Join our Core Web Platform team for a 6-month structured internship. You will collaborate with senior engineers on accessible React components, state management, automated unit tests with Vitest, and performance profiling. Selection consists of an online coding assessment followed by two technical interviews.',
      applicationRequirements:
        'Submit your resume, GitHub profile, and links to two React projects. No fees or sensitive identity documents are collected during application.',
      additionalNotes: 'Shortlisted candidates receive calendar invites via official company email.',
    },
  },
};

function buildSeedAnalysis(id, analyzedAt, input) {
  const evaluation = evaluateOpportunityRisk(input);
  return {
    id,
    analyzedAt,
    input,
    ...evaluation,
  };
}

export const INITIAL_ANALYSES = [
  buildSeedAnalysis('scn-1042', '2026-12-09T16:20:00.000Z', HERO_SAMPLE_JOB),
  buildSeedAnalysis('scn-1041', '2026-12-08T11:45:00.000Z', DEMO_OPPORTUNITY_PRESETS.lowRisk.data),
  buildSeedAnalysis('scn-1040', '2026-12-07T14:10:00.000Z', DEMO_OPPORTUNITY_PRESETS.mediumRisk.data),
  buildSeedAnalysis('scn-1039', '2026-12-06T09:30:00.000Z', {
    jobTitle: 'Cybersecurity Operations Intern',
    jobType: 'Internship',
    companyName: 'SentinelGrid Cyber Defense',
    companyWebsite: 'https://sentinelgrid.example.org',
    jobLocation: 'Pune, India',
    workMode: 'On-site',
    recruiterName: 'Vikram Kulkarni',
    recruiterEmail: 'careers@sentinelgrid.example.org',
    recruiterContact: '',
    recruitmentPlatform: 'Campus Placement',
    applicationUrl: 'https://sentinelgrid.example.org/internships/soc',
    salaryAmount: '28,000 INR',
    paymentFrequency: 'Monthly',
    experienceRequired: 'Final year undergraduate',
    workHours: '40 hrs/week',
    jobDescription:
      'Assist our Security Operations Center with log triage, SIEM alert enrichment, phishing header analysis, and weekly vulnerability summaries. Includes mentorship from senior SOC analysts and two rounds of technical interviews.',
    applicationRequirements: 'Academic transcript and resume.',
    additionalNotes: 'Campus placement cell coordination.',
  }),
  buildSeedAnalysis('scn-1038', '2026-12-05T18:05:00.000Z', {
    jobTitle: 'Global Data Entry & Certificate Specialist',
    jobType: 'Remote',
    companyName: 'QuickEarn Talent Network',
    companyWebsite: '',
    jobLocation: 'Work From Home',
    workMode: 'Remote',
    recruiterName: 'Priya Desk',
    recruiterEmail: 'quickearn.onboarding@yahoo.com',
    recruiterContact: 'Telegram @quickearn_jobs',
    recruitmentPlatform: 'WhatsApp / Telegram',
    applicationUrl: 'https://tinyurl.com/qe-fast-track',
    salaryAmount: '35,000 INR',
    paymentFrequency: 'Weekly',
    experienceRequired: 'None',
    workHours: '1 hr/day',
    jobDescription:
      'Make money fast from your smartphone! No interview, instant offer letter and verified internship certificate after paying a small certificate fee and security deposit via GPay.',
    applicationRequirements: 'Pay Rs. 999 certificate fee and send bank account number for weekly payouts.',
    additionalNotes: 'DM on Telegram immediately.',
  }),
  buildSeedAnalysis('scn-1037', '2026-12-04T10:15:00.000Z', {
    jobTitle: 'Product Design Associate',
    jobType: 'Full-time',
    companyName: 'Lumina Studio Labs',
    companyWebsite: 'https://luminastudio.example.io',
    jobLocation: 'Remote (India)',
    workMode: 'Remote',
    recruiterName: 'Siddharth Rao',
    recruiterEmail: 'talent@luminastudio.example.io',
    recruiterContact: '',
    recruitmentPlatform: 'Indeed',
    applicationUrl: 'https://luminastudio.example.io/jobs/product-design',
    salaryAmount: '7,50,000 INR',
    paymentFrequency: 'Annually',
    experienceRequired: '1-2 years',
    workHours: '40 hrs/week',
    jobDescription:
      'Design user-centered B2B SaaS workflows in Figma, maintain our design token library, and conduct user usability sessions with engineering and product leads.',
    applicationRequirements: 'Figma portfolio link and brief case study walkthrough.',
    additionalNotes: 'Three-stage interview loop.',
  }),
];

export const WEEKLY_ACTIVITY_DATA = [
  { day: 'Mon', analyses: 4, flagged: 1 },
  { day: 'Tue', analyses: 7, flagged: 2 },
  { day: 'Wed', analyses: 5, flagged: 2 },
  { day: 'Thu', analyses: 9, flagged: 4 },
  { day: 'Fri', analyses: 11, flagged: 3 },
  { day: 'Sat', analyses: 6, flagged: 2 },
  { day: 'Sun', analyses: 8, flagged: 3 },
];

export const SCAM_CATEGORIES_DATA = [
  {
    id: 'pay-to-apply',
    title: 'Pay-to-Apply Scams',
    severity: 'Critical',
    summary:
      'Fraudsters demand upfront registration, training, laptop security, or certificate fees before issuing an offer.',
    redFlags: [
      'Requests for UPI, wire transfer, gift cards, or crypto deposits',
      'Claims that fees are "100% refundable after first salary"',
      'Charging for mandatory "training kits" or offer letter generation',
    ],
    example:
      '"Congratulations! You are selected. Pay Rs. 1,499 registration fee via UPI within 3 hours to activate your onboarding portal."',
  },
  {
    id: 'fake-company',
    title: 'Fake Recruiters & Impersonation',
    severity: 'High',
    summary:
      'Scammers impersonate well-known firms or invent shell companies with lookalike domains and free webmail.',
    redFlags: [
      'Recruiter emails from @gmail.com, @yahoo.com, or misspelled domains (e.g., @company-careers-hr.com)',
      'No verifiable careers listing on the real company website',
      'Interviews conducted solely over WhatsApp text or Telegram',
    ],
    example:
      '"From: hr.novatech.careers@gmail.com — We reviewed your profile and selected you directly for Remote Intern."',
  },
  {
    id: 'unrealistic-salary',
    title: 'Unrealistic Salary Promises',
    severity: 'High',
    summary:
      'Luring students with abnormally high stipends or daily payouts for minimal effort and zero experience.',
    redFlags: [
      'Stipends 3x–5x above market rates for 1–2 hours of daily work',
      '"Earn Rs. 5,000/day by reviewing apps or simple data entry"',
      'Guaranteed placement without technical evaluation',
    ],
    example:
      '"Part-time Remote Intern: Earn Rs. 90,000/month working just 2 hours a day. No skills or interview required."',
  },
  {
    id: 'pii-theft',
    title: 'Personal Information Theft',
    severity: 'Critical',
    summary:
      'Harvesting sensitive government IDs, banking credentials, or OTPs disguised as KYC or background verification.',
    redFlags: [
      'Asking for Aadhaar, PAN, SSN, or passport scans prior to any interview',
      'Requesting bank login credentials, card CVVs, or verification OTPs',
      'Links to unencrypted forms asking for financial details',
    ],
    example:
      '"Upload front/back of Aadhaar, PAN, and cancelled cheque to complete pre-interview HR verification."',
  },
  {
    id: 'fake-certificate',
    title: 'Fake Internship Certificates',
    severity: 'Medium',
    summary:
      'Targeting college students who need mandatory internship credits by selling worthless certificates.',
    redFlags: [
      'Selling "guaranteed internship completion certificates" for a fee',
      'No real engineering/product mentorship or project deliverables',
      'Pressure tactics targeting academic submission deadlines',
    ],
    example:
      '"Complete our 15-day self-paced program for Rs. 2,500 and receive an ISO-certified industry internship letter."',
  },
];

export const SUPPORT_FAQS = [
  {
    q: 'Does a Low Risk score guarantee that a job offer is genuine?',
    a: 'No. ScamShield AI calculates indicative heuristic risk signals from the details you submit. Always verify the employer independently via official company websites, corporate registries, and direct HR contacts.',
  },
  {
    q: 'Does ScamShield AI verify companies or recruiter emails in real time?',
    a: 'In this frontend prototype, analysis runs locally using simulated rule-based scoring. No live WHOIS, DNS, or external corporate registry lookups are performed.',
  },
  {
    q: 'Where is my analysis history and saved opportunity data stored?',
    a: 'All analyses, saved items, and demo profile preferences are persisted locally in your browser via localStorage. Clearing browser data resets the workspace to sample defaults.',
  },
  {
    q: 'What should I do if a recruiter asks for a registration or laptop deposit fee?',
    a: 'Stop all communication immediately and do not transfer money. Legitimate employers never require candidates to pay fees to apply, interview, or activate onboarding portals.',
  },
  {
    q: 'Can this frontend connect to a Python FastAPI ML model later?',
    a: 'Yes. Scoring logic is isolated inside frontend/src/features/analyze/services/scoringEngine.js and dispatched via frontend/src/features/analyze/services/analysisService.js using API endpoints configured in frontend/src/services/api/endpoints.js.',
  },
];

export const INITIAL_USER = {
  id: 'usr-demo-01',
  fullName: 'Aarav Mehta',
  email: 'aarav.mehta@university.edu',
  role: 'Final-Year CS Student',
  institution: 'National Institute of Technology',
  avatarInitials: 'AM',
  plan: 'Student Demo Workspace',
  joinedAt: '2026-10-14',
};

export const INITIAL_SETTINGS = {
  emailAlerts: true,
  highRiskWarnings: true,
  weeklyDigest: false,
  compactTables: false,
  themeMode: 'hybrid',
  themeAccent: 'arctic-mint',
};
