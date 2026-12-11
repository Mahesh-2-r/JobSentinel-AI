import { apiClient, formatFastApiError } from '@/services/api';
import type { BackendHistoryItemDTO } from '@/services/api';
import type { JobDraftPayload, JobDraftRecord } from '@/types/job.types';
import type { UserProfile } from '@/types/user.types';

export interface BackendUserProfileDTO {
  id: string;
  full_name: string;
  email: string;
  role: 'job_seeker' | 'admin';
  role_tier?: 'super_admin' | 'admin' | 'moderator' | 'user';
  status: 'active' | 'suspended' | 'pending';
  institution: string | null;
  headline: string | null;
  phone: string | null;
  bio: string | null;
  avatar_url: string | null;
  joined_at: string;
  scans_count: number;
}

export function mapBackendUser(dto: BackendUserProfileDTO): UserProfile {
  return {
    id: dto.id,
    fullName: dto.full_name,
    email: dto.email,
    role: dto.role,
    roleTier: dto.role_tier ?? (dto.role === 'admin' ? 'super_admin' : 'user'),
    status: dto.status,
    institution: dto.institution ?? undefined,
    avatarUrl: dto.avatar_url,
    joinedAt: dto.joined_at,
    scansCount: dto.scans_count,
  };
}

export async function loginViaApi(payload: {
  email: string;
  password: string;
  expected_role?: 'job_seeker' | 'admin';
}): Promise<BackendUserProfileDTO> {
  try {
    const res = await apiClient.post<{ user: BackendUserProfileDTO }>('/auth/login', payload);
    return res.data.user;
  } catch (err) {
    throw formatFastApiError(err);
  }
}

export async function registerViaApi(payload: {
  full_name: string;
  email: string;
  password: string;
  institution?: string;
}): Promise<BackendUserProfileDTO> {
  try {
    const res = await apiClient.post<{ user: BackendUserProfileDTO }>('/auth/register', payload);
    return res.data.user;
  } catch (err) {
    throw formatFastApiError(err);
  }
}

export async function fetchMyProfileViaApi(userId: string): Promise<BackendUserProfileDTO> {
  try {
    const res = await apiClient.get<BackendUserProfileDTO>('/users/me', {
      params: { user_id: userId },
    });
    return res.data;
  } catch (err) {
    throw formatFastApiError(err);
  }
}

export async function updateMyProfileViaApi(payload: {
  user_id: string;
  full_name: string;
  institution?: string;
  headline?: string;
  phone?: string;
  bio?: string;
}): Promise<BackendUserProfileDTO> {
  try {
    const res = await apiClient.patch<BackendUserProfileDTO>('/users/me', payload);
    return res.data;
  } catch (err) {
    throw formatFastApiError(err);
  }
}

export async function changeMyPasswordViaApi(payload: {
  user_id: string;
  current_password: string;
  new_password: string;
}): Promise<void> {
  try {
    await apiClient.post('/users/me/password', payload);
  } catch (err) {
    throw formatFastApiError(err);
  }
}

// -------- Workspace: Saved Jobs, Safety Guidelines, Settings --------

export interface SavedJobsApiResponse {
  user_id: string;
  saved_ids: string[];
  items: Array<Record<string, unknown>>;
  storage_mode: string;
}

export async function fetchSavedJobsViaApi(userId: string): Promise<SavedJobsApiResponse> {
  try {
    const res = await apiClient.get<SavedJobsApiResponse>('/workspace/saved-jobs', {
      params: { user_id: userId },
    });
    return res.data;
  } catch (err) {
    throw formatFastApiError(err);
  }
}

export async function saveJobViaApi(analysisId: string, userId: string): Promise<string[]> {
  try {
    const res = await apiClient.post<{ saved_ids: string[] }>(
      `/workspace/saved-jobs/${encodeURIComponent(analysisId)}`,
      null,
      { params: { user_id: userId } }
    );
    return res.data.saved_ids;
  } catch (err) {
    throw formatFastApiError(err);
  }
}

export async function removeSavedJobViaApi(analysisId: string, userId: string): Promise<string[]> {
  try {
    const res = await apiClient.delete<{ saved_ids: string[] }>(
      `/workspace/saved-jobs/${encodeURIComponent(analysisId)}`,
      { params: { user_id: userId } }
    );
    return res.data.saved_ids;
  } catch (err) {
    throw formatFastApiError(err);
  }
}

export interface SafetyModuleDTO {
  id: string;
  category: string;
  severity: 'High' | 'Medium' | 'Low';
  title: string;
  summary: string;
  red_flag: string;
  safe_practice: string;
}

export interface SafetyChecklistItemDTO {
  id: string;
  title: string;
  description: string;
}

export interface SafetyGuidelinesApiResponse {
  modules: SafetyModuleDTO[];
  checklist: SafetyChecklistItemDTO[];
  completed_ids: string[];
}

export async function fetchSafetyGuidelinesViaApi(
  userId: string
): Promise<SafetyGuidelinesApiResponse> {
  try {
    const res = await apiClient.get<SafetyGuidelinesApiResponse>('/workspace/safety-guidelines', {
      params: { user_id: userId },
    });
    return res.data;
  } catch (err) {
    throw formatFastApiError(err);
  }
}

export async function updateSafetyChecklistViaApi(
  userId: string,
  completedIds: string[]
): Promise<string[]> {
  try {
    const res = await apiClient.patch<{ completed_ids: string[] }>(
      '/workspace/safety-guidelines/checklist',
      { user_id: userId, completed_ids: completedIds }
    );
    return res.data.completed_ids;
  } catch (err) {
    throw formatFastApiError(err);
  }
}

export interface WorkspaceSettingsDTO {
  user_id: string;
  email_alerts: boolean;
  high_risk_auto_save: boolean;
  default_min_risk_filter: 'all' | 'Low' | 'Medium' | 'High';
  compact_tables: boolean;
  updated_at?: string | null;
}

export async function fetchWorkspaceSettingsViaApi(
  userId: string
): Promise<WorkspaceSettingsDTO> {
  try {
    const res = await apiClient.get<WorkspaceSettingsDTO>('/workspace/settings', {
      params: { user_id: userId },
    });
    return res.data;
  } catch (err) {
    throw formatFastApiError(err);
  }
}

export async function updateWorkspaceSettingsViaApi(
  payload: WorkspaceSettingsDTO
): Promise<WorkspaceSettingsDTO> {
  try {
    const res = await apiClient.patch<WorkspaceSettingsDTO>('/workspace/settings', payload);
    return res.data;
  } catch (err) {
    throw formatFastApiError(err);
  }
}

// -------- Admin Console --------

export interface AdminUsersListDTO {
  total: number;
  active_count: number;
  suspended_count: number;
  job_seeker_count: number;
  admin_count: number;
  users: BackendUserProfileDTO[];
  storage_mode: string;
}

export async function fetchAdminUsersViaApi(): Promise<AdminUsersListDTO> {
  try {
    const res = await apiClient.get<AdminUsersListDTO>('/admin/users');
    return res.data;
  } catch (err) {
    throw formatFastApiError(err);
  }
}

export async function updateAdminUserViaApi(
  userId: string,
  payload: { status?: 'active' | 'suspended'; institution?: string; role_tier?: 'super_admin' | 'admin' | 'moderator' | 'user' }
): Promise<BackendUserProfileDTO> {
  try {
    const res = await apiClient.patch<BackendUserProfileDTO>(
      `/admin/users/${encodeURIComponent(userId)}`,
      payload
    );
    return res.data;
  } catch (err) {
    throw formatFastApiError(err);
  }
}

export async function deleteAdminUserViaApi(userId: string): Promise<void> {
  try {
    await apiClient.delete(`/admin/users/${encodeURIComponent(userId)}`);
  } catch (err) {
    throw formatFastApiError(err);
  }
}

export interface AdminJobsMonitorDTO {
  total: number;
  limit: number;
  offset: number;
  storage_mode: string;
  items: BackendHistoryItemDTO[];
}

export async function fetchAdminJobsViaApi(params: {
  q?: string;
  risk_level?: string;
  limit?: number;
}): Promise<AdminJobsMonitorDTO> {
  try {
    const res = await apiClient.get<AdminJobsMonitorDTO>('/admin/jobs', { params });
    return res.data;
  } catch (err) {
    throw formatFastApiError(err);
  }
}

export interface DatasetRecordDTO {
  id: string;
  name: string;
  source: string;
  description: string;
  row_count: number;
  fraudulent_count: number;
  genuine_count: number;
  columns: string[];
  is_builtin: boolean;
  created_at: string;
}

export interface DatasetListDTO {
  total: number;
  datasets: DatasetRecordDTO[];
  canonical_columns: Record<string, string>;
  storage_mode: string;
}

export async function fetchAdminDatasetsViaApi(): Promise<DatasetListDTO> {
  try {
    const res = await apiClient.get<DatasetListDTO>('/admin/datasets');
    return res.data;
  } catch (err) {
    throw formatFastApiError(err);
  }
}

export async function createAdminDatasetViaApi(payload: {
  name: string;
  source: string;
  description: string;
  format: 'csv' | 'json' | 'metadata';
  content?: string;
}): Promise<DatasetRecordDTO> {
  try {
    const res = await apiClient.post<DatasetRecordDTO>('/admin/datasets', payload);
    return res.data;
  } catch (err) {
    throw formatFastApiError(err);
  }
}

export async function deleteAdminDatasetViaApi(datasetId: string): Promise<void> {
  try {
    await apiClient.delete(`/admin/datasets/${encodeURIComponent(datasetId)}`);
  } catch (err) {
    throw formatFastApiError(err);
  }
}

export interface AdminModelTelemetryDTO {
  model_name: string;
  model_status: string;
  is_demo_fallback: boolean;
  supports_predict_proba: boolean;
  load_error: string | null;
  loaded_at: string | null;
  expected_features: string[];
  canonical_features: string[];
  storage_mode: string;
  total_analyses: number;
  average_risk_score: number | null;
  fraud_prediction_threshold: number;
  ml_enable_shap: boolean;
  score_buckets: Array<{ range: string; count: number }>;
  top_indicator_categories: Array<{ category: string; count: number }>;
}

export async function fetchAdminModelTelemetryViaApi(): Promise<AdminModelTelemetryDTO> {
  try {
    const res = await apiClient.get<AdminModelTelemetryDTO>('/admin/models');
    return res.data;
  } catch (err) {
    throw formatFastApiError(err);
  }
}

export async function reloadAdminModelViaApi(): Promise<AdminModelTelemetryDTO> {
  try {
    const res = await apiClient.post<AdminModelTelemetryDTO>('/admin/models/reload');
    return res.data;
  } catch (err) {
    throw formatFastApiError(err);
  }
}

export interface AdminSettingsDTO {
  high_risk_threshold: number;
  medium_risk_threshold: number;
  fraud_prediction_threshold: number;
  allow_public_registration: boolean;
  ml_enable_shap: boolean;
  updated_at?: string | null;
}

export async function fetchAdminSettingsViaApi(): Promise<AdminSettingsDTO> {
  try {
    const res = await apiClient.get<AdminSettingsDTO>('/admin/settings');
    return res.data;
  } catch (err) {
    throw formatFastApiError(err);
  }
}

export async function updateAdminSettingsViaApi(
  payload: AdminSettingsDTO
): Promise<AdminSettingsDTO> {
  try {
    const res = await apiClient.patch<AdminSettingsDTO>('/admin/settings', payload);
    return res.data;
  } catch (err) {
    throw formatFastApiError(err);
  }
}

// -------- Workspace: User-Owned Saved Job Drafts --------

function sanitizeDraftPayload(payload: JobDraftPayload): JobDraftPayload {
  return {
    submission_mode: payload.submission_mode === 'url' ? 'url' : 'paste',
    job_title: (payload.job_title || '').slice(0, 200),
    company_name: (payload.company_name || '').slice(0, 200),
    job_description: (payload.job_description || '').slice(0, 30000),
    job_url: (payload.job_url || '').slice(0, 2048),
    location: (payload.location || '').slice(0, 200),
    employment_type: (payload.employment_type || '').slice(0, 100),
    salary_offered: (payload.salary_offered || '').slice(0, 150),
    salary_period: (payload.salary_period || '').slice(0, 30),
    working_hours_per_week:
      typeof payload.working_hours_per_week === 'number' &&
      payload.working_hours_per_week >= 1 &&
      payload.working_hours_per_week <= 120
        ? payload.working_hours_per_week
        : null,
    recruiter_name: (payload.recruiter_name || '').slice(0, 150),
    recruiter_email: (payload.recruiter_email || '').slice(0, 254),
    recruiter_phone: (payload.recruiter_phone || '').slice(0, 40),
    company_website: (payload.company_website || '').slice(0, 2048),
    industry: (payload.industry || '').slice(0, 120),
    work_mode: (payload.work_mode || '').slice(0, 40),
    experience_required: (payload.experience_required || '').slice(0, 150),
    required_skills: (payload.required_skills || '').slice(0, 600),
    education_required: (payload.education_required || '').slice(0, 150),
    asked_for_fee: payload.asked_for_fee || 'unknown',
    identity_docs_requested: payload.identity_docs_requested || 'unknown',
    communication_channel: payload.communication_channel || '',
    interview_conducted: payload.interview_conducted || 'unknown',
    guaranteed_employment: payload.guaranteed_employment || 'unknown',
    extracted_fields: Array.isArray(payload.extracted_fields)
      ? payload.extracted_fields.slice(0, 30)
      : [],
    source_analysis_id: payload.source_analysis_id ?? null,
  };
}

export async function fetchDraftsViaApi(): Promise<{
  user_id: string;
  total: number;
  drafts: JobDraftRecord[];
}> {
  try {
    const res = await apiClient.get<{
      user_id: string;
      total: number;
      drafts: JobDraftRecord[];
    }>('/workspace/drafts');
    return res.data;
  } catch (err) {
    throw formatFastApiError(err);
  }
}

export async function createDraftViaApi(
  payload: JobDraftPayload
): Promise<JobDraftRecord> {
  try {
    const res = await apiClient.post<JobDraftRecord>(
      '/workspace/drafts',
      sanitizeDraftPayload(payload)
    );
    return res.data;
  } catch (err) {
    throw formatFastApiError(err);
  }
}

export async function updateDraftViaApi(
  draftId: string,
  payload: JobDraftPayload
): Promise<JobDraftRecord> {
  try {
    const res = await apiClient.patch<JobDraftRecord>(
      `/workspace/drafts/${encodeURIComponent(draftId)}`,
      sanitizeDraftPayload(payload)
    );
    return res.data;
  } catch (err) {
    throw formatFastApiError(err);
  }
}

export async function deleteDraftViaApi(draftId: string): Promise<void> {
  try {
    await apiClient.delete(`/workspace/drafts/${encodeURIComponent(draftId)}`);
  } catch (err) {
    throw formatFastApiError(err);
  }
}
