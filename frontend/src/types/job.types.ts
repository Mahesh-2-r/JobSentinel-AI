export type FeeQuestionAnswer = 'yes' | 'no' | 'unsure';

export interface JobScanInput {
  jobTitle: string;
  companyName: string;
  jobDescription: string;
  jobUrl?: string;
  recruiterEmail?: string;
  companyWebsite?: string;
  salaryOffered?: string;
  askedForFee: FeeQuestionAnswer;
}
