import type { ScamReport } from '@/types/report.types';

function daysAgoIso(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return d.toISOString();
}

export const INITIAL_MOCK_REPORTS: ScamReport[] = [
  {
    id: 'rep-seed-201',
    analysisId: 'demo-seed-101',
    jobTitle: 'Remote Data Entry & Certificate Intern',
    companyName: 'QuickEarn Talent Network',
    recruiterName: 'HR Talent Desk',
    recruiterEmail: 'quickearn.hr@gmail.com',
    jobUrl: 'https://bit.ly/quickearn-intern-apply',
    description:
      'Asked candidates to transfer a ₹1,499 refundable portal activation fee via UPI and send Aadhaar photos on Telegram.',
    evidenceFileName: 'telegram-upi-screenshot.png',
    status: 'Under Review',
    submittedAt: daysAgoIso(1),
    submittedByEmail: 'jobseeker@jobsentinel.demo',
  },
  {
    id: 'rep-seed-202',
    jobTitle: 'Cloud Support Trainee (Unverified)',
    companyName: 'Apex Horizon Consulting',
    recruiterName: 'R. Verma',
    recruiterEmail: 'apex.hr.desk@yahoo.com',
    jobUrl: 'https://tinyurl.com/apex-trainee-form',
    description:
      'Offered guaranteed offer letter without interview in exchange for a ₹2,000 laptop security deposit.',
    status: 'Pending',
    submittedAt: daysAgoIso(3),
    submittedByEmail: 'jobseeker@jobsentinel.demo',
  },
];
