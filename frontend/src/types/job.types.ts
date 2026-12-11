export type FeeQuestionAnswer = 'yes' | 'no' | 'unsure' | 'unknown';
export type IdentityDocQuestionAnswer = 'yes' | 'no' | 'unsure' | 'unknown';
export type CommunicationChannelOption =
  | ''
  | 'official_portal_email'
  | 'company_email'
  | 'phone_call'
  | 'whatsapp'
  | 'telegram'
  | 'other'
  | 'unknown';
export type InterviewConductedOption = 'yes' | 'no_interview' | 'not_yet' | 'unknown';
export type GuaranteedEmploymentOption = 'no' | 'yes' | 'unknown';
export type SubmissionMode = 'paste' | 'url';

export type WorkModeOption = 'remote' | 'hybrid' | 'on-site' | '';
export type SalaryPeriodOption = 'hourly' | 'daily' | 'weekly' | 'monthly' | 'annually' | '';

export interface JobScanInput {
  jobTitle: string;
  companyName: string;
  jobDescription: string;
  jobUrl?: string;
  recruiterName?: string;
  recruiterEmail?: string;
  recruiterPhone?: string;
  companyWebsite?: string;
  salaryOffered?: string;
  askedForFee: FeeQuestionAnswer;
  identityDocsRequested?: IdentityDocQuestionAnswer;
  communicationChannel?: CommunicationChannelOption;
  interviewConducted?: InterviewConductedOption;
  guaranteedEmployment?: GuaranteedEmploymentOption;
  submissionMode?: SubmissionMode;
  parentAnalysisId?: string;
  sourceDraftId?: string;
  industry?: string;
  location?: string;
  workMode?: WorkModeOption;
  employmentType?: string;
  salaryPeriod?: SalaryPeriodOption;
  workingHoursPerWeek?: number | '';
  experienceRequired?: string;
  requiredSkills?: string;
  educationRequired?: string;
  companySize?: string;
  benefits?: string;
}

export interface JobDraftPayload {
  submission_mode: SubmissionMode;
  job_title: string;
  company_name: string;
  job_description: string;
  job_url: string;
  location: string;
  employment_type: string;
  salary_offered: string;
  salary_period: string;
  working_hours_per_week?: number | null;
  recruiter_name: string;
  recruiter_email: string;
  recruiter_phone: string;
  company_website: string;
  industry: string;
  work_mode: string;
  experience_required: string;
  required_skills: string;
  education_required: string;
  asked_for_fee: string;
  identity_docs_requested: string;
  communication_channel: string;
  interview_conducted: string;
  guaranteed_employment: string;
  extracted_fields: string[];
  source_analysis_id?: string | null;
}

export interface JobDraftRecord extends JobDraftPayload {
  draft_id: string;
  user_id: string;
  created_at: string;
  updated_at: string;
}

export interface TextExtractResponse {
  job_title?: string | null;
  company_name?: string | null;
  salary_offered?: string | null;
  salary_period?: string | null;
  location?: string | null;
  work_mode?: string | null;
  employment_type?: string | null;
  recruiter_name?: string | null;
  recruiter_email?: string | null;
  recruiter_phone?: string | null;
  company_website?: string | null;
  job_url?: string | null;
  required_skills: string[];
  experience_required?: string | null;
  education_required?: string | null;
  working_hours_per_week?: number | null;
  selection_process?: string | null;
  application_instructions?: string | null;
  payment_requirements_detected: boolean;
  identity_docs_detected: boolean;
  asked_for_fee_hint?: string | null;
  identity_docs_hint?: string | null;
  communication_channel_hint?: string | null;
  interview_conducted_hint?: string | null;
  guaranteed_employment_hint?: string | null;
  extracted_fields: string[];
  inference_note: string;
}

export interface UrlExtractResponse {
  success: boolean;
  status:
    | 'extracted'
    | 'login_protected'
    | 'unsupported_site'
    | 'unreachable'
    | 'blocked_ssrf'
    | string;
  source_url: string;
  message: string;
  raw_text?: string | null;
  extracted?: TextExtractResponse | null;
}
