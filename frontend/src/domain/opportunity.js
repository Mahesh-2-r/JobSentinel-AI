/**
 * Centralized Data Models & Domain Constants
 * Aligns frontend payloads with future FastAPI Pydantic schemas & MongoDB documents.
 */

export const USER_ROLES = {
  ADMIN: 'admin',
  STUDENT: 'student',
  RECRUITER: 'recruiter',
};

export const LISTING_STATUSES = {
  PENDING: 'Pending',
  ACTIVE: 'Active',
  REJECTED: 'Rejected',
};

export function getRoleHomePath(role) {
  if (role === USER_ROLES.ADMIN) return '/admin/dashboard';
  if (role === USER_ROLES.RECRUITER) return '/recruiter/dashboard';
  return '/student/dashboard';
}

export const RISK_LEVELS = {
  LOW: 'Low Risk',
  MEDIUM: 'Medium Risk',
  HIGH: 'High Risk',
};

export const SEVERITY_LEVELS = {
  HIGH: 'High',
  MEDIUM: 'Medium',
  LOW: 'Low',
  NONE: 'None',
};

export const RISK_COLORS = {
  LOW: 'var(--risk-low)',
  MEDIUM: 'var(--risk-medium)',
  HIGH: 'var(--risk-high)',
};

export const JOB_TYPES = ['Full-time', 'Part-time', 'Internship', 'Remote'];
export const WORK_MODES = ['Remote', 'Hybrid', 'On-site'];
export const PAYMENT_FREQUENCIES = ['Monthly', 'Hourly', 'Weekly', 'Annually', 'Stipend (Fixed)', 'Unpaid'];
export const RECRUITMENT_PLATFORMS = [
  'LinkedIn',
  'Indeed',
  'Internshala',
  'Naukri',
  'Company Career Page',
  'WhatsApp / Telegram',
  'Cold Email',
  'Campus Placement',
  'Other',
];

/**
 * Determine Risk Level label & risk metadata from 0-100 score.
 */
export function getRiskMeta(score) {
  if (score >= 61) {
    return {
      level: RISK_LEVELS.HIGH,
      key: 'high',
      color: RISK_COLORS.HIGH,
      textClass: 'text-[var(--risk-high)]',
      bgClass: 'bg-[var(--risk-high-bg)]',
      borderClass: 'border-[var(--risk-high-border)]',
      summary: 'Multiple strong fraud indicators detected. Proceed with extreme caution.',
    };
  }
  if (score >= 31) {
    return {
      level: RISK_LEVELS.MEDIUM,
      key: 'medium',
      color: RISK_COLORS.MEDIUM,
      textClass: 'text-[var(--risk-medium)]',
      bgClass: 'bg-[var(--risk-medium-bg)]',
      borderClass: 'border-[var(--risk-medium-border)]',
      summary: 'Some suspicious or unverified patterns found. Independent verification advised.',
    };
  }
  return {
    level: RISK_LEVELS.LOW,
    key: 'low',
    color: RISK_COLORS.LOW,
    textClass: 'text-[var(--risk-low)]',
    bgClass: 'bg-[var(--risk-low-bg)]',
    borderClass: 'border-[var(--risk-low-border)]',
    summary: 'Few risk signals detected by heuristic rules. Still verify independently.',
  };
}

export function createEmptyOpportunityInput() {
  return {
    jobTitle: '',
    jobType: 'Internship',
    companyName: '',
    companyWebsite: '',
    jobLocation: '',
    workMode: 'Remote',
    recruiterName: '',
    recruiterEmail: '',
    recruiterContact: '',
    recruitmentPlatform: 'LinkedIn',
    applicationUrl: '',
    salaryAmount: '',
    paymentFrequency: 'Monthly',
    experienceRequired: '',
    workHours: '',
    jobDescription: '',
    applicationRequirements: '',
    additionalNotes: '',
  };
}
