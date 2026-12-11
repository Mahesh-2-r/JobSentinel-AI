import type { JobScanInput } from '@/types/job.types';

export interface SampleJobPreset {
  id: string;
  label: string;
  badgeText: string;
  data: JobScanInput;
}

export const SAMPLE_JOB_PRESETS: SampleJobPreset[] = [
  {
    id: 'high-risk-scam',
    label: 'High Risk Sample (Fee & Telegram Trap)',
    badgeText: 'High Risk Demo',
    data: {
      jobTitle: 'Remote Data Entry & Onboarding Intern',
      companyName: 'Confidential Talent Hub',
      jobUrl: 'https://bit.ly/fast-onboarding-intern',
      recruiterEmail: 'hr.talentdesk99@gmail.com',
      companyWebsite: '',
      salaryOffered: '₹85,000 / month for 2 hrs/day',
      askedForFee: 'yes',
      industry: 'Operations',
      location: 'Remote, India',
      workMode: 'remote',
      employmentType: 'Internship',
      salaryPeriod: 'monthly',
      workingHoursPerWeek: 10,
      experienceRequired: 'No experience required',
      jobDescription:
        'Urgent hiring with immediate joining and no interview required! Earn ₹85,000/month working just 2 hours a day from your phone. Candidates must pay a refundable registration fee of ₹1,499 via UPI and submit Aadhaar and bank details on Telegram to activate your training portal.',
    },
  },
  {
    id: 'medium-risk-ambiguous',
    label: 'Medium Risk Sample (Domain Mismatch & WhatsApp)',
    badgeText: 'Medium Risk Demo',
    data: {
      jobTitle: 'Junior Operations Analyst',
      companyName: 'Vanguard Metrics Staffing',
      jobUrl: 'https://vanguardmetrics.example.com/apply',
      recruiterEmail: 'meera.recruiting@outlook.com',
      companyWebsite: 'https://vanguardmetrics.example.com',
      salaryOffered: '₹45,000 / month',
      askedForFee: 'no',
      industry: 'Finance & Analytics',
      location: 'Bengaluru, India',
      workMode: 'hybrid',
      employmentType: 'Full-time',
      salaryPeriod: 'monthly',
      workingHoursPerWeek: 40,
      experienceRequired: '0-2 years',
      requiredSkills: 'Excel, SQL, Reporting',
      jobDescription:
        'Looking for motivated fresh graduates for project onboarding with limited slots available. Responsibilities include spreadsheet tracking and client coordination. Initial screening will happen via WhatsApp call before document submission.',
    },
  },
  {
    id: 'low-risk-standard',
    label: 'Low Risk Sample (Verified Format & Market Pay)',
    badgeText: 'Low Risk Demo',
    data: {
      jobTitle: 'Frontend Engineering Intern (React & TypeScript)',
      companyName: 'Northstar FinTech Systems',
      jobUrl: 'https://northstarfintech.example.com/careers/frontend-intern',
      recruiterEmail: 'careers@northstarfintech.example.com',
      companyWebsite: 'https://northstarfintech.example.com',
      salaryOffered: '₹30,000 / month stipend',
      askedForFee: 'no',
      industry: 'Technology',
      location: 'Bengaluru, India',
      workMode: 'hybrid',
      employmentType: 'Internship',
      salaryPeriod: 'monthly',
      workingHoursPerWeek: 40,
      experienceRequired: '0-1 years',
      requiredSkills: 'React, TypeScript, CSS',
      educationRequired: 'B.Tech / B.E. in Computer Science (pursuing or completed)',
      companySize: '201-500 employees',
      jobDescription:
        'Join our Core Web Platform engineering team for a 6-month structured internship. You will collaborate with senior engineers on accessible React and TypeScript interfaces, write automated tests, and participate in weekly code reviews. Selection includes a coding assessment followed by two technical interviews.',
    },
  },
  {
    id: 'senior-high-salary-legit',
    label: 'Legitimate High Salary Senior Role',
    badgeText: 'Senior Benchmark',
    data: {
      jobTitle: 'Staff Machine Learning Engineer',
      companyName: 'Helios Cloud Technologies',
      jobUrl: 'https://helioscloud.example.com/careers/staff-ml',
      recruiterEmail: 'engineering-hiring@helioscloud.example.com',
      companyWebsite: 'https://helioscloud.example.com',
      salaryOffered: '$215,000 / year',
      askedForFee: 'no',
      industry: 'Technology',
      location: 'San Francisco, CA, United States',
      workMode: 'hybrid',
      employmentType: 'Full-time',
      salaryPeriod: 'annually',
      workingHoursPerWeek: 40,
      experienceRequired: '8+ years',
      requiredSkills: 'Python, PyTorch, Distributed Systems, MLOps',
      educationRequired: 'MS/BS in Computer Science or equivalent experience',
      companySize: '501-1000 employees',
      benefits: 'Annual performance bonus, RSUs, comprehensive health benefits',
      jobDescription:
        'Lead production ranking and distributed model inference architecture. Selection involves an initial technical phone screen, systems architecture review, and panel interviews with principal engineers.',
    },
  },
];
