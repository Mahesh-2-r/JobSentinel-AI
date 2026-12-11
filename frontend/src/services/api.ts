import axios, { AxiosError } from 'axios';
import type { JobScanInput } from '@/types/job.types';
import type { ScamReport } from '@/types/report.types';

// FIXED: Read both VITE_USE_MOCK and legacy VITE_USE_MOCK_ANALYSIS so live backend mode engages reliably.
const rawMockFlag = import.meta.env.VITE_USE_MOCK ?? import.meta.env.VITE_USE_MOCK_ANALYSIS;
export const USE_MOCK = rawMockFlag !== 'false';

const rawBaseUrl = (import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api/v1').trim();
export const API_BASE_URL = rawBaseUrl.replace(/\/+$/, '');

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

export class ApiRequestError extends Error {
  status: number;
  code: string;
  isNetworkError: boolean;
  fieldErrors: Record<string, string>;

  constructor(
    message: string,
    options: {
      status?: number;
      code?: string;
      isNetworkError?: boolean;
      fieldErrors?: Record<string, string>;
    } = {}
  ) {
    super(message);
    this.name = 'ApiRequestError';
    this.status = options.status ?? 0;
    this.code = options.code ?? 'api_error';
    this.isNetworkError = options.isNetworkError ?? false;
    this.fieldErrors = options.fieldErrors ?? {};
  }
}

const BACKEND_FIELD_LABELS: Record<string, string> = {
  job_title: 'Job Title',
  company_name: 'Company Name',
  job_description: 'Job Description',
  recruiter_email: 'Recruiter Email',
  salary: 'Salary Offered',
  application_url: 'Job URL',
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
      const isTimeout = axiosErr.code === 'ECONNABORTED';
      return new ApiRequestError(
        isTimeout
          ? 'The FastAPI backend took too long to respond. Please try again.'
          : 'Could not reach the FastAPI backend. Ensure the server is running or enable VITE_USE_MOCK=true.',
        {
          status: 0,
          code: isTimeout ? 'timeout' : 'network_error',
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
      return new ApiRequestError(parts.join(' • '), {
        status,
        code: String(data.error || 'validation_error'),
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
      return new ApiRequestError(parts.join(' • '), {
        status,
        code: 'validation_error',
        fieldErrors,
      });
    }

    // Shape 3: HTTPException / payload_too_large / generic { detail: string }
    if (data && typeof data.detail === 'string' && data.detail.trim()) {
      return new ApiRequestError(data.detail.trim(), {
        status,
        code: typeof data.error === 'string' ? data.error : `http_${status}`,
      });
    }

    if (status === 413) {
      return new ApiRequestError('The submitted job description exceeds the server size limit.', {
        status,
        code: 'payload_too_large',
      });
    }

    return new ApiRequestError(`Backend request failed with HTTP ${status}.`, {
      status,
      code: `http_${status}`,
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
  recruiter_email: string | null;
  salary: string | null;
  application_url: string | null;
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
      impact?: number;
      direction?: string;
      description: string;
    }>;
    note?: string;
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
  const contextAddons: string[] = [];
  if (input.companyWebsite?.trim()) {
    contextAddons.push(`Company Website: ${input.companyWebsite.trim()}`);
  }
  if (input.askedForFee === 'yes') {
    contextAddons.push('Applicant reported: Recruiter asked to pay an upfront fee or deposit.');
  } else if (input.askedForFee === 'unsure') {
    contextAddons.push('Applicant reported: Unsure whether an upfront payment or fee was implied.');
  }

  const combinedDescription = [input.jobDescription.trim(), ...contextAddons]
    .filter(Boolean)
    .join('\n\n');

  return {
    job_title: input.jobTitle.trim(),
    company_name: input.companyName.trim() || null,
    job_description: combinedDescription,
    recruiter_email: input.recruiterEmail?.trim() || null,
    salary: input.salaryOffered?.trim() || null,
    application_url: normalizeOptionalUrl(input.jobUrl),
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

/**
 * GET /health check against FastAPI root derived from VITE_API_BASE_URL
 */
export async function getBackendHealthFromApi(): Promise<{ status: string } | null> {
  try {
    const healthUrl = `${API_BASE_URL.replace(/\/api\/v1$/, '')}/health`;
    const response = await apiClient.get<{ status: string }>(healthUrl, { timeout: 3000 });
    return response.data;
  } catch {
    return null;
  }
}

export interface BackendHistoryItemDTO {
  analysis_id: string;
  created_at: string;
  job_title: string;
  company_name: string | null;
  prediction: string;
  fraud_risk_score: number;
  risk_level: 'Low' | 'Medium' | 'High';
  indicator_count: number;
  indicator_categories: string[];
  model_name: string;
  model_status: string;
}

export interface BackendHistoryResponseDTO {
  total: number;
  limit: number;
  offset: number;
  storage_mode: string;
  items: BackendHistoryItemDTO[];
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
