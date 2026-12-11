export type ReportStatus = 'Pending' | 'Under Review' | 'Resolved';

export interface ScamReport {
  id: string;
  analysisId?: string;
  jobTitle: string;
  companyName: string;
  recruiterName?: string;
  recruiterEmail?: string;
  jobUrl?: string;
  description: string;
  evidenceFileName?: string;
  status: ReportStatus;
  submittedAt: string;
  submittedByEmail?: string;
}
