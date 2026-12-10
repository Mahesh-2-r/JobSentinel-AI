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
    id: 'fake-offers',
    title: 'Fake Job Offers & Unsolicited Appointments',
    severity: 'Critical',
    summary:
      'Fraudsters send unsolicited "selected" letters or instant offers without any real application or evaluation process.',
    redFlags: [
      'Receiving an offer letter for a role you never applied to',
      'Claims of "direct selection" or 100% job guarantee with zero technical review',
      'Generic greetings ("Dear Candidate") and mismatched PDF letterheads',
    ],
    example:
      '"Dear Candidate, your profile from a job board has been shortlisted for direct joining—sign the attached offer within 24 hours."',
  },
  {
    id: 'pay-to-apply',
    title: 'Advance Payment & Deposit Scams',
    severity: 'Critical',
    summary:
      'Fraudsters demand upfront registration, training, laptop security, or certificate fees before issuing an offer or onboarding.',
    redFlags: [
      'Requests for UPI, wire transfer, gift cards, or crypto deposits',
      'Claims that fees are "100% refundable after first salary"',
      'Charging for mandatory "training kits" or offer letter generation',
    ],
    example:
      '"Congratulations! You are selected. Pay Rs. 1,499 registration fee via UPI within 3 hours to activate your onboarding portal."',
  },
  {
    id: 'fake-agencies',
    title: 'Fake Recruitment Agencies & Certificate Mills',
    severity: 'High',
    summary:
      'Bogus consultancies and paid internship mills collect placement fees from students with promises of guaranteed corporate interviews.',
    redFlags: [
      'Consultancies guaranteeing MNC placements after an upfront placement retainer',
      'Selling "ISO-certified internship completion letters" for course credits',
      'Refusal to disclose the actual hiring client company name',
    ],
    example:
      '"Pay our Rs. 2,500 placement registration charge to unlock guaranteed interviews with top tier IT companies."',
  },
  {
    id: 'interview-scams',
    title: 'Interview Scams & Chat-Only Screening',
    severity: 'High',
    summary:
      'Scammers skip live video/technical evaluation and stage brief text-only chats on messaging apps or distribute malicious assignment archives.',
    redFlags: [
      'Interviews conducted purely via Telegram, WhatsApp, or Signal messages',
      'Downloading compiled .exe / password-protected project binaries as a "test"',
      'Instant approval in 10 minutes with zero engineering or behavioral questions',
    ],
    example:
      '"Our HR manager is conducting all final interviews right now on Telegram text chat (@hr_desk_official)."',
  },
  {
    id: 'fake-company',
    title: 'Suspicious Recruiter Emails',
    severity: 'High',
    summary:
      'Impersonators reach out using free personal webmail accounts or deceptive lookalike sender addresses that fail corporate domain checks.',
    redFlags: [
      'Recruiter emails from @gmail.com, @yahoo.com, or free webmail providers',
      'Extra hyphens or subtle typos in sender domain (@company-careers-hr.com)',
      'Display name says an MNC brand while the underlying @domain is unrelated',
    ],
    example:
      '"From: hr.novatech.careers@gmail.com — We reviewed your profile and selected you directly for Remote Intern."',
  },
  {
    id: 'fake-websites',
    title: 'Fake Company Websites & Lookalike Portals',
    severity: 'High',
    summary:
      'Cloned career portals imitate established tech brands on newly registered domains or unsecured HTTP links to harvest credentials.',
    redFlags: [
      'Missing HTTPS, broken links, or copied generic marketing text across pages',
      'Shortened URLs (bit.ly / tinyurl) hiding the true destination portal',
      'Career page domain differs from the official corporate homepage',
    ],
    example:
      '"Apply exclusively through https://bit.ly/corp-onboarding-portal or http://techcorp-careers-verify.example"',
  },
  {
    id: 'wfh-scams',
    title: 'Work-from-Home & Task-Payment Traps',
    severity: 'High',
    summary:
      'Inflated daily-payout remote listings lure students into fake data-entry, app-rating, or money/package-forwarding schemes.',
    redFlags: [
      '"Earn Rs. 5,000/day by liking posts, data entry, or reviewing apps"',
      'Stipends 3x–5x above market rates for 1–2 hours of daily effort',
      'Prepaid "task recharge" schemes where payouts lock until you deposit more',
    ],
    example:
      '"Part-time Remote Intern: Earn Rs. 90,000/month working just 2 hours a day. No skills or interview required."',
  },
  {
    id: 'pii-theft',
    title: 'Identity Theft & Sensitive Document Harvesting',
    severity: 'Critical',
    summary:
      'Harvesting sensitive government IDs, banking credentials, or OTPs disguised as mandatory pre-interview KYC verification.',
    redFlags: [
      'Asking for Aadhaar, PAN, SSN, or passport scans prior to any formal offer',
      'Requesting bank login credentials, card CVVs, or verification OTPs',
      'Links to Google Forms / third-party sheets collecting tax & bank numbers',
    ],
    example:
      '"Upload front/back of Aadhaar, PAN, and cancelled cheque to complete pre-interview HR verification."',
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
    a: 'Yes. Scoring logic is isolated inside src/services/analysis/scoringEngine.js and dispatched via src/services/analysis/analysisService.js using API endpoints configured in src/config/api.js.',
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
