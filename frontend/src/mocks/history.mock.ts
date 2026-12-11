import { runSimulatedAnalysis } from '@/mocks/analysis.mock';
import type { AnalysisResult } from '@/types/analysis.types';

function daysAgoIso(daysAgo: number, hour = 11): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(hour, 25, 0, 0);
  return d.toISOString();
}

export function createSeedHistoryRecords(): AnalysisResult[] {
  const s1 = runSimulatedAnalysis({
    jobTitle: 'Remote Data Entry & Certificate Intern',
    companyName: 'QuickEarn Talent Network',
    jobUrl: 'https://bit.ly/quickearn-intern-apply',
    recruiterEmail: 'quickearn.hr@gmail.com',
    companyWebsite: '',
    salaryOffered: '₹75,000 / month · 2 hrs/day',
    askedForFee: 'yes',
    jobDescription:
      'Urgent hiring with no interview required! Earn fast working just 2 hours a day from home. Pay a refundable registration fee of ₹1,499 via UPI and message us on Telegram with Aadhaar details.',
  });
  s1.id = 'demo-seed-101';
  s1.analyzedAt = daysAgoIso(0, 10);

  const s2 = runSimulatedAnalysis({
    jobTitle: 'Frontend Engineering Intern',
    companyName: 'Northstar FinTech Systems',
    jobUrl: 'https://northstarfintech.example.com/careers/frontend-intern',
    recruiterEmail: 'careers@northstarfintech.example.com',
    companyWebsite: 'https://northstarfintech.example.com',
    salaryOffered: '₹30,000 / month stipend',
    askedForFee: 'no',
    jobDescription:
      'Join our web engineering team for a 6-month structured internship building accessible React and TypeScript workflows. Selection involves an online coding assessment followed by two technical interviews.',
  });
  s2.id = 'demo-seed-102';
  s2.analyzedAt = daysAgoIso(1, 15);

  const s3 = runSimulatedAnalysis({
    jobTitle: 'Junior Operations Analyst',
    companyName: 'Vanguard Metrics Staffing',
    jobUrl: 'https://vanguardmetrics.example.com/apply',
    recruiterEmail: 'meera.recruiting@outlook.com',
    companyWebsite: '',
    salaryOffered: '₹45,000 / month',
    askedForFee: 'no',
    jobDescription:
      'Looking for fresh graduates for project onboarding with limited slots available. Responsibilities include spreadsheet tracking and client coordination. Initial screening will happen via WhatsApp call.',
  });
  s3.id = 'demo-seed-103';
  s3.analyzedAt = daysAgoIso(2, 14);

  const s4 = runSimulatedAnalysis({
    jobTitle: 'Cybersecurity Analyst Intern',
    companyName: 'SentinelGrid Defense Labs',
    jobUrl: 'https://sentinelgrid.example.org/careers/soc-intern',
    recruiterEmail: 'talent@sentinelgrid.example.org',
    companyWebsite: 'https://sentinelgrid.example.org',
    salaryOffered: '₹28,000 / month',
    askedForFee: 'no',
    jobDescription:
      'Assist our security operations center with alert triage, log review, and documentation. Two rounds of technical interviews with our engineering leads.',
  });
  s4.id = 'demo-seed-104';
  s4.analyzedAt = daysAgoIso(4, 12);

  return [s1, s2, s3, s4];
}
