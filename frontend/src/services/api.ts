import axios, { AxiosError } from 'axios';
import type {
  JobScanInput,
  TextExtractResponse,
  UrlExtractResponse,
} from '@/types/job.types';
import type { ScamReport } from '@/types/report.types';

// Live FastAPI backend mode is active unless VITE_USE_MOCK is explicitly set to "true".
const rawMockFlag = import.meta.env.VITE_USE_MOCK ?? import.meta.env.VITE_USE_MOCK_ANALYSIS;
export const USE_MOCK = rawMockFlag === 'true';

const rawBaseUrl = (import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api/v1').trim();
export const API_BASE_URL = rawBaseUrl.replace(/\/+$/, '');
const AUTH_SESSION_STORAGE_KEY = 'jobsentinel_auth_session_v1';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  try {
    const raw =
      localStorage.getItem(AUTH_SESSION_STORAGE_KEY) ||
      sessionStorage.getItem(AUTH_SESSION_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as {
        isAuthenticated?: boolean;
        userId?: string | null;
      };
      if (parsed?.isAuthenticated && parsed.userId) {
        config.headers = config.headers ?? {};
        (config.headers as Record<string, string>)['X-User-Id'] = parsed.userId;
      }
    }
  } catch {
    // Ignore storage read errors in restricted contexts
  }
  return config;
});

export type ApiErrorCategory =
  | 'backend_unavailable'
  | 'invalid_input'
  | 'model_unavailable'
  | 'analysis_timeout'
  | 'unexpected_backend_error'
  | 'api_error';

export class ApiRequestError extends Error {
  status: number;
  code: string;
  errorCategory: ApiErrorCategory;
  isNetworkError: boolean;
  fieldErrors: Record<string, string>;

  constructor(
    message: string,
    options: {
      status?: number;
      code?: string;
      errorCategory?: ApiErrorCategory;
      isNetworkError?: boolean;
      fieldErrors?: Record<string, string>;
    } = {}
  ) {
    super(message);
    this.name = 'ApiRequestError';
    this.status = options.status ?? 0;
    this.code = options.code ?? 'api_error';
    this.errorCategory = options.errorCategory ?? 'api_error';
    this.isNetworkError = options.isNetworkError ?? false;
    this.fieldErrors = options.fieldErrors ?? {};
  }
}

const BACKEND_FIELD_LABELS: Record<string, string> = {
  job_title: 'Job Title',
  company_name: 'Company Name',
  job_description: 'Complete Job Description',
  recruiter_name: 'Recruiter Name',
  recruiter_email: 'Recruiter Email',
  recruiter_phone: 'Recruiter Phone Number',
  salary: 'Salary / Stipend',
  application_url: 'Job URL',
  url: 'Job URL',
  report_reason: 'Report Reason',
  details: 'Suspicious Activity Description',
  location: 'Location',
  employment_type: 'Employment Type',
  experience_required: 'Experience Required',
};

function prettifyFieldName(rawLoc: string): string {
  const cleaned = rawLoc.replace(/^body\./, '').trim();
  if (BACKEND_FIELD_LABELS[cleaned]) {
    return BACKEND_FIELD_LABELS[cleaned];
  }
  return cleaned
    .split(/[._]/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

function cleanValidationMessage(rawMsg: string): string {
  return rawMsg.replace(/^Value error,\s*/i, '').trim();
}

export function formatFastApiError(error: unknown): ApiRequestError {
  if (error instanceof ApiRequestError) {
    return error;
  }

  if (axios.isAxiosError(error)) {
    const axiosErr = error as AxiosError<Record<string, unknown>>;
    const status = axiosErr.response?.status ?? 0;
    const data = axiosErr.response?.data;

    if (!axiosErr.response) {
      const isTimeout =
        axiosErr.code === 'ECONNABORTED' ||
        /timeout/i.test(axiosErr.message || '');
      if (isTimeout) {
        return new ApiRequestError(
          `Analysis request timed out while waiting for the FastAPI backend (${API_BASE_URL}). Please try again.`,
          {
            status: 0,
            code: 'analysis_timeout',
            errorCategory: 'analysis_timeout',
            isNetworkError: true,
          }
        );
      }

      const origin = typeof window !== 'undefined' ? window.location.origin : 'this browser origin';
      return new ApiRequestError(
        `Backend unavailable: Could not reach the FastAPI server at ${API_BASE_URL}. Ensure FastAPI is running and CORS permits ${origin}.`,
        {
          status: 0,
          code: 'backend_unavailable',
          errorCategory: 'backend_unavailable',
          isNetworkError: true,
        }
      );
    }

    const fieldErrors: Record<string, string> = {};

    // Shape 1: Custom FastAPI validation wrapper { error, detail, errors: [{ field, message }] }
    if (data && Array.isArray(data.errors) && data.errors.length > 0) {
      const parts: string[] = [];
      for (const item of data.errors as Array<{ field?: string; message?: string }>) {
        const rawField = (item.field || '').replace(/^body\./, '');
        const msg = cleanValidationMessage(item.message || 'Invalid input.');
        if (rawField) {
          fieldErrors[rawField] = msg;
          parts.push(`${prettifyFieldName(rawField)}: ${msg}`);
        } else {
          parts.push(msg);
        }
      }
      return new ApiRequestError(`Invalid input: ${parts.join(' • ')}`, {
        status,
        code: String(data.error || 'validation_error'),
        errorCategory: 'invalid_input',
        fieldErrors,
      });
    }

    // Shape 2: Default FastAPI 422 RequestValidationError { detail: [{ loc, msg, type }] }
    if (data && Array.isArray(data.detail) && data.detail.length > 0) {
      const parts: string[] = [];
      for (const item of data.detail as Array<{ loc?: Array<string | number>; msg?: string }>) {
        const locParts = (item.loc || []).map(String).filter((seg) => seg !== 'body');
        const rawField = locParts.join('.');
        const msg = cleanValidationMessage(item.msg || 'Invalid value.');
        if (rawField) {
          fieldErrors[rawField] = msg;
          parts.push(`${prettifyFieldName(rawField)}: ${msg}`);
        } else {
          parts.push(msg);
        }
      }
      return new ApiRequestError(`Invalid input: ${parts.join(' • ')}`, {
        status,
        code: 'validation_error',
        errorCategory: 'invalid_input',
        fieldErrors,
      });
    }

    if (status === 413) {
      return new ApiRequestError(
        'Invalid input: The submitted job description exceeds the server size limit.',
        {
          status,
          code: 'payload_too_large',
          errorCategory: 'invalid_input',
        }
      );
    }

    if (status === 408 || status === 504) {
      return new ApiRequestError(
        'Analysis timed out before the FastAPI server completed processing. Please try again.',
        {
          status,
          code: 'analysis_timeout',
          errorCategory: 'analysis_timeout',
        }
      );
    }

    if (status === 503 || (data && data.error === 'model_unavailable')) {
      const detail =
        data && typeof data.detail === 'string' && data.detail.trim()
          ? data.detail.trim()
          : 'The Adaption-trained ML model is not available on the backend server.';
      return new ApiRequestError(detail, {
        status,
        code: 'model_unavailable',
        errorCategory: 'model_unavailable',
      });
    }

    // Shape 3: HTTPException / generic { detail: string }
    if (data && typeof data.detail === 'string' && data.detail.trim()) {
      const category: ApiErrorCategory =
        status === 400 || status === 422
          ? 'invalid_input'
          : status >= 500
            ? 'unexpected_backend_error'
            : 'api_error';
      return new ApiRequestError(data.detail.trim(), {
        status,
        code: typeof data.error === 'string' ? data.error : `http_${status}`,
        errorCategory: category,
      });
    }

    if (status >= 500) {
      return new ApiRequestError(
        `Unexpected backend failure (HTTP ${status}). Check FastAPI logs and try again.`,
        {
          status,
          code: `http_${status}`,
          errorCategory: 'unexpected_backend_error',
        }
      );
    }

    return new ApiRequestError(`Backend request failed with HTTP ${status}.`, {
      status,
      code: `http_${status}`,
      errorCategory: 'api_error',
    });
  }

  if (error instanceof Error) {
    return new ApiRequestError(error.message);
  }

  return new ApiRequestError('An unexpected error occurred while contacting the API.');
}

// -------- FastAPI Wire Types --------

export interface BackendJobAnalyzePayload {
  job_title: string;
  company_name: string | null;
  job_description: string;
  recruiter_name: string | null;
  recruiter_email: string | null;
  recruiter_phone: string | null;
  salary: string | null;
  location: string | null;
  employment_type: string | null;
  experience_required: string | null;
  application_url: string | null;
  company_website: string | null;
  industry: string | null;
  work_mode: string | null;
  working_hours_per_week: number | null;
  salary_period: string | null;
  required_skills: string[] | null;
  education_required: string | null;
  company_size: string | null;
  benefits: string | null;
  asked_for_fee: string | null;
  identity_docs_requested: string | null;
  communication_channel: string | null;
  interview_conducted: string | null;
  guaranteed_employment: string | null;
  submission_mode: string | null;
  parent_analysis_id: string | null;
  source_draft_id: string | null;
}

export interface BackendIndicatorDTO {
  code: string;
  category: string;
  severity: 'low' | 'medium' | 'high';
  title: string;
  description: string;
  evidence: string | null;
  is_verified_fact: boolean;
  score_impact: number;
}

export interface BackendAnalysisResponseDTO {
  analysis_id: string;
  created_at: string;
  owner_user_id?: string | null;
  parent_analysis_id?: string | null;
  job_title: string;
  company_name: string | null;
  prediction: string;
  fraud_risk_score: number;
  risk_level: 'Low' | 'Medium' | 'High';
  suspicious_indicators: BackendIndicatorDTO[];
  verification_boundary_note: string;
  explanation: string;
  explainability?: {
    method: string;
    available: boolean;
    summary: string;
    top_features?: Array<{
      feature: string;
      value?: unknown;
      impact?: number | null;
      direction?: string | null;
      description: string;
    }>;
    note?: string | null;
  };
  recommendations: string[];
  model_name: string;
  model_status: string;
  model_info?: {
    model_name: string;
    model_status: string;
    is_demo_fallback: boolean;
    raw_model_score: number | null;
    score_calibration_note: string;
  };
  storage_mode: string;
  model_assessment?: import('@/types/analysis.types').ModelAssessmentSummary | null;
  salary_reality?: import('@/types/analysis.types').SalaryRealityResult | null;
  trust_graph?: import('@/types/analysis.types').RecruitmentTrustGraphResult | null;
  scam_evidence?: import('@/types/analysis.types').ScamEvidenceBreakdownResult | null;
  recommended_actions?: import('@/types/analysis.types').RecommendedActionPlan | null;
  data_sources?: import('@/types/analysis.types').DataSourceRecord[];
  submitted_input?: Partial<JobScanInput> | null;
}

function normalizeOptionalUrl(raw?: string): string | null {
  const trimmed = raw?.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^[a-z0-9.-]+\.[a-z]{2,}(\/.*)?$/i.test(trimmed)) {
    return `https://${trimmed}`;
  }
  return trimmed;
}

export function buildFastApiAnalyzePayload(input: JobScanInput): BackendJobAnalyzePayload {
  const skillsList = input.requiredSkills
    ? input.requiredSkills
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    : null;

  const hoursNumeric =
    input.workingHoursPerWeek !== undefined &&
    input.workingHoursPerWeek !== '' &&
    Number.isFinite(Number(input.workingHoursPerWeek)) &&
    Number(input.workingHoursPerWeek) >= 1
      ? Number(input.workingHoursPerWeek)
      : null;

  return {
    job_title: input.jobTitle.trim(),
    company_name: input.companyName.trim() || null,
    job_description: input.jobDescription.trim(),
    recruiter_name: input.recruiterName?.trim() || null,
    recruiter_email: input.recruiterEmail?.trim() || null,
    recruiter_phone: input.recruiterPhone?.trim() || null,
    salary: input.salaryOffered?.trim() || null,
    location: input.location?.trim() || null,
    employment_type: input.employmentType?.trim() || null,
    experience_required: input.experienceRequired?.trim() || null,
    application_url: normalizeOptionalUrl(input.jobUrl),
    company_website: normalizeOptionalUrl(input.companyWebsite),
    industry: input.industry?.trim() || null,
    work_mode: input.workMode?.trim() || null,
    working_hours_per_week: hoursNumeric,
    salary_period: input.salaryPeriod?.trim() || null,
    required_skills: skillsList && skillsList.length > 0 ? skillsList : null,
    education_required: input.educationRequired?.trim() || null,
    company_size: input.companySize?.trim() || null,
    benefits: input.benefits?.trim() || null,
    asked_for_fee: input.askedForFee || 'unknown',
    identity_docs_requested: input.identityDocsRequested || 'unknown',
    communication_channel: input.communicationChannel?.trim() || 'unknown',
    interview_conducted: input.interviewConducted || 'unknown',
    guaranteed_employment: input.guaranteedEmployment || 'unknown',
    submission_mode: input.submissionMode || 'paste',
    parent_analysis_id: input.parentAnalysisId || null,
    source_draft_id: input.sourceDraftId || null,
  };
}

/**
 * POST /analyze on FastAPI backend via Axios
 */
export async function postAnalyzeJobToApi(
  input: JobScanInput
): Promise<BackendAnalysisResponseDTO> {
  try {
    const payload = buildFastApiAnalyzePayload(input);
    const response = await apiClient.post<BackendAnalysisResponseDTO>('/analyze', payload);
    return response.data;
  } catch (err) {
    throw formatFastApiError(err);
  }
}

/**
 * POST /analyze/{analysis_id}/rescan on FastAPI backend via Axios
 */
export async function rescanJobViaApi(
  analysisId: string,
  input: JobScanInput
): Promise<BackendAnalysisResponseDTO> {
  const payload = buildFastApiAnalyzePayload({
    ...input,
    parentAnalysisId: analysisId,
  });
  try {
    const response = await apiClient.post<BackendAnalysisResponseDTO>(
      `/analyze/${encodeURIComponent(analysisId)}/rescan`,
      payload
    );
    return response.data;
  } catch (err) {
    // If an older scan exists only in localStorage (after ephemeral backend restart),
    // gracefully submit a fresh analysis while preserving parentAnalysisId.
    if (axios.isAxiosError(err) && err.response?.status === 404) {
      try {
        const fallbackResponse = await apiClient.post<BackendAnalysisResponseDTO>(
          '/analyze',
          payload
        );
        return fallbackResponse.data;
      } catch (fallbackErr) {
        throw formatFastApiError(fallbackErr);
      }
    }
    throw formatFastApiError(err);
  }
}

/**
 * POST /analyze/extract to infer job metadata from raw posting description
 */
export async function extractJobFromTextViaApi(
  rawText: string
): Promise<TextExtractResponse> {
  try {
    const response = await apiClient.post<TextExtractResponse>('/analyze/extract', {
      raw_text: rawText,
    });
    return response.data;
  } catch (err) {
    throw formatFastApiError(err);
  }
}

/**
 * POST /analyze/extract-url to safely retrieve and parse public job URLs
 */
export async function extractJobFromUrlViaApi(
  url: string
): Promise<UrlExtractResponse> {
  try {
    const normalized = normalizeOptionalUrl(url) || url.trim();
    const response = await apiClient.post<UrlExtractResponse>('/analyze/extract-url', {
      url: normalized,
    });
    return response.data;
  } catch (err) {
    throw formatFastApiError(err);
  }
}

/**
 * GET /analyze/{analysis_id} on FastAPI backend via Axios
 */
export async function getAnalysisByIdFromApi(
  analysisId: string
): Promise<BackendAnalysisResponseDTO> {
  try {
    const response = await apiClient.get<BackendAnalysisResponseDTO>(
      `/analyze/${encodeURIComponent(analysisId)}`
    );
    return response.data;
  } catch (err) {
    throw formatFastApiError(err);
  }
}

export interface BackendHealthDTO {
  status: string;
  api_available: boolean;
  api_status: string;
  model_ready: boolean;
  readiness_note: string;
  timestamp: string;
  version: string;
  environment: string;
  ml_model: {
    model_name: string;
    model_status: string;
    model_loaded: boolean;
    ready: boolean;
    is_demo_fallback: boolean;
    configured: boolean;
    load_error: string | null;
    supports_predict_proba: boolean;
  };
  database: {
    configured: boolean;
    connected: boolean;
    mode: string;
    last_error?: string | null;
  };
}

export type BackendHealthCheckOutcome =
  | { reachable: true; data: BackendHealthDTO }
  | { reachable: false; error: ApiRequestError };

/**
 * GET /api/v1/health on FastAPI backend via Axios
 */
export async function checkBackendHealthViaApi(): Promise<BackendHealthCheckOutcome> {
  try {
    const response = await apiClient.get<BackendHealthDTO>('/health', { timeout: 4000 });
    return { reachable: true, data: response.data };
  } catch (err) {
    return { reachable: false, error: formatFastApiError(err) };
  }
}

/**
 * Legacy helper preserved for compatibility; prefers GET /api/v1/health
 */
export async function getBackendHealthFromApi(): Promise<BackendHealthDTO | null> {
  const outcome = await checkBackendHealthViaApi();
  return outcome.reachable ? outcome.data : null;
}

export interface BackendHistoryItemDTO {
  analysis_id: string;
  created_at: string;
  owner_user_id?: string | null;
  parent_analysis_id?: string | null;
  job_title: string;
  company_name: string | null;
  prediction: string;
  fraud_risk_score: number;
  risk_level: 'Low' | 'Medium' | 'High';
  indicator_count: number;
  indicator_categories: string[];
  model_name: string;
  model_status: string;
  submitted_input?: Partial<JobScanInput> | null;
}

export interface BackendHistoryResponseDTO {
  total: number;
  limit: number;
  offset: number;
  storage_mode: string;
  items: BackendHistoryItemDTO[];
}

export async function getWorkspaceScanHistoryFromApi(
  limit = 50
): Promise<BackendHistoryResponseDTO> {
  try {
    const response = await apiClient.get<BackendHistoryResponseDTO>('/workspace/scan-history', {
      params: { limit },
    });
    return response.data;
  } catch (err) {
    throw formatFastApiError(err);
  }
}

export interface BackendReportCreatePayload {
  analysis_id: string | null;
  job_title: string;
  company_name: string | null;
  recruiter_email: string | null;
  application_url: string | null;
  report_reason: string;
  details: string;
  reporter_role: string | null;
}

export interface BackendReportResponseDTO {
  report_id: string;
  analysis_id: string | null;
  job_title: string;
  company_name: string | null;
  recruiter_email: string | null;
  application_url: string | null;
  report_reason: string;
  details: string;
  reporter_role: string | null;
  status: string;
  created_at: string;
  storage_mode: string;
}

export interface BackendReportListResponseDTO {
  total: number;
  limit: number;
  offset: number;
  storage_mode: string;
  reports: BackendReportResponseDTO[];
}

function inferReportReason(description: string, jobUrl?: string): string {
  const text = description.toLowerCase();
  if (/fee|deposit|pay|upi|transfer|charge|advance/.test(text)) return 'asked_for_money';
  if (/whatsapp|telegram|signal/.test(text)) return 'unsolicited_messaging';
  if (/aadhaar|pan|ssn|passport|bank|otp|cvv/.test(text)) return 'identity_theft';
  if (/salary|stipend|per day|weekly|guarantee/.test(text)) return 'misleading_salary';
  if (/bit\.ly|tinyurl|phish|login/.test(text) || Boolean(jobUrl?.trim())) return 'phishing_link';
  return 'fake_company';
}

export function buildFastApiReportPayload(
  input: Omit<ScamReport, 'id' | 'status' | 'submittedAt'>,
  reporterRole = 'job_seeker'
): BackendReportCreatePayload {
  const detailsParts = [
    input.description.trim(),
    input.recruiterName?.trim() ? `Recruiter Name: ${input.recruiterName.trim()}` : '',
    input.evidenceFileName?.trim() ? `Attached Evidence: ${input.evidenceFileName.trim()}` : '',
  ].filter(Boolean);

  return {
    analysis_id: input.analysisId || null,
    job_title: input.jobTitle.trim(),
    company_name: input.companyName.trim() || null,
    recruiter_email: input.recruiterEmail?.trim() || null,
    application_url: normalizeOptionalUrl(input.jobUrl),
    report_reason: inferReportReason(input.description, input.jobUrl),
    details: detailsParts.join('\n'),
    reporter_role: reporterRole,
  };
}

/**
 * GET /dashboard/history on FastAPI backend via Axios
 */
export async function getDashboardHistoryFromApi(limit = 50): Promise<BackendHistoryResponseDTO> {
  try {
    const response = await apiClient.get<BackendHistoryResponseDTO>('/dashboard/history', {
      params: { limit },
    });
    return response.data;
  } catch (err) {
    throw formatFastApiError(err);
  }
}

/**
 * POST /reports on FastAPI backend via Axios
 */
export async function postReportToApi(
  input: Omit<ScamReport, 'id' | 'status' | 'submittedAt'>,
  reporterRole = 'job_seeker'
): Promise<BackendReportResponseDTO> {
  try {
    const payload = buildFastApiReportPayload(input, reporterRole);
    const response = await apiClient.post<BackendReportResponseDTO>('/reports', payload);
    return response.data;
  } catch (err) {
    throw formatFastApiError(err);
  }
}

/**
 * GET /reports on FastAPI backend via Axios
 */
export async function getReportsFromApi(limit = 50): Promise<BackendReportListResponseDTO> {
  try {
    const response = await apiClient.get<BackendReportListResponseDTO>('/reports', {
      params: { limit },
    });
    return response.data;
  } catch (err) {
    throw formatFastApiError(err);
  }
}

export interface BackendDashboardStatsDTO {
  total_analyses: number;
  fraudulent_count: number;
  genuine_count: number;
  risk_level_distribution: Record<string, number>;
  average_risk_score: number | null;
  top_indicator_categories: Array<{ category: string; count: number }>;
  total_reports: number;
  storage_mode: string;
  data_note: string;
}

/**
 * GET /dashboard/stats on FastAPI backend via Axios
 */
export async function getDashboardStatsFromApi(): Promise<BackendDashboardStatsDTO> {
  try {
    const response = await apiClient.get<BackendDashboardStatsDTO>('/dashboard/stats');
    return response.data;
  } catch (err) {
    throw formatFastApiError(err);
  }
}

/**
 * DELETE /analyze/{analysisId} on FastAPI backend via Axios
 */
export async function deleteAnalysisFromApi(analysisId: string): Promise<void> {
  try {
    await apiClient.delete(`/analyze/${encodeURIComponent(analysisId)}`);
  } catch (err) {
    throw formatFastApiError(err);
  }
}

/**
 * PATCH /reports/{reportId} on FastAPI backend via Axios
 */
export async function patchReportStatusToApi(
  reportId: string,
  status: string
): Promise<BackendReportResponseDTO> {
  try {
    const response = await apiClient.patch<BackendReportResponseDTO>(
      `/reports/${encodeURIComponent(reportId)}`,
      { status }
    );
    return response.data;
  } catch (err) {
    throw formatFastApiError(err);
  }
}

/**
 * DELETE /reports/{reportId} on FastAPI backend via Axios
 */
export async function deleteReportFromApi(reportId: string): Promise<void> {
  try {
    await apiClient.delete(`/reports/${encodeURIComponent(reportId)}`);
  } catch (err) {
    throw formatFastApiError(err);
  }
}
