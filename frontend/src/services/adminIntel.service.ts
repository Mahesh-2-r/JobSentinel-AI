import { apiClient, formatFastApiError } from '@/services/api';

export type DataOrigin = 'live' | 'demo_seed';
export type CaseSeverity = 'Critical' | 'High' | 'Medium' | 'Low';
export type CaseStatus =
  | 'New'
  | 'Under investigation'
  | 'Awaiting evidence'
  | 'Confirmed fraudulent'
  | 'Confirmed legitimate'
  | 'Inconclusive'
  | 'Closed';

export interface ThreatPulseEventDTO {
  event_id: string;
  title: string;
  summary: string;
  category: string;
  severity: CaseSeverity;
  timestamp: string;
  source_type: string;
  reference_id?: string | null;
  reviewed: boolean;
  data_origin: DataOrigin;
}

export interface ThreatPulseResponseDTO {
  events: ThreatPulseEventDTO[];
  live_count: number;
  demo_count: number;
  note: string;
}

export interface NetworkNodeDTO {
  id: string;
  node_type:
    | 'job_posting'
    | 'recruiter_email'
    | 'company_name'
    | 'website_domain'
    | 'application_link'
    | 'payment_indicator';
  label: string;
  sublabel?: string | null;
  risk_level: 'High' | 'Medium' | 'Low';
  reference_id?: string | null;
  details: Record<string, unknown>;
  data_origin: DataOrigin;
}

export interface NetworkEdgeDTO {
  id: string;
  source: string;
  target: string;
  relationship_type: string;
  verification_status: 'confirmed' | 'suspected' | 'unverified';
  notes: string;
  updated_at: string;
}

export interface ScamNetworkResponseDTO {
  nodes: NetworkNodeDTO[];
  edges: NetworkEdgeDTO[];
  disclaimer: string;
}

export interface DnaMatchDTO {
  pair_id: string;
  source_id: string;
  source_title: string;
  target_id: string;
  target_title: string;
  similarity_score: number;
  matching_characteristics: string[];
  supporting_evidence: string[];
  related_case_id?: string | null;
  disclaimer: string;
  data_origin: DataOrigin;
}

export interface DnaComparisonResponseDTO {
  items: Array<{
    id: string;
    title: string;
    company: string;
    recruiter_email?: string | null;
    salary?: string | null;
    risk_score: number;
    signals: string[];
    description_excerpt: string;
  }>;
  pairwise_similarity: DnaMatchDTO[];
  shared_phrases: string[];
  disclaimer: string;
}

export type RecruiterVerificationStatus =
  | 'Verified with evidence'
  | 'Mismatch detected'
  | 'Unable to verify'
  | 'Under investigation';

export interface CaseTimelineEventDTO {
  timestamp: string;
  actor: string;
  action: string;
  details: string;
}

export interface RecruiterIdentityDTO {
  recruiter_id: string;
  recruiter_name: string;
  claimed_company: string;
  email_address: string;
  email_domain: string;
  company_website?: string | null;
  official_careers_page?: string | null;
  consistency_summary: string;
  public_evidence: string[];
  evidence_attachments: string[];
  status: RecruiterVerificationStatus;
  notes: string[];
  history: CaseTimelineEventDTO[];
  updated_at: string;
  data_origin: DataOrigin;
}

export interface InvestigationCaseDTO {
  case_id: string;
  analysis_id?: string | null;
  job_title: string;
  company_name: string;
  recruiter_name?: string | null;
  recruiter_email?: string | null;
  report_source: string;
  risk_score: number;
  ai_findings: string[];
  severity: CaseSeverity;
  status: CaseStatus;
  assigned_investigator: string;
  final_decision?: string | null;
  created_at: string;
  updated_at: string;
  notes: Array<{ note_id: string; author: string; content: string; created_at: string }>;
  evidence: Array<{
    evidence_id: string;
    label: string;
    source: string;
    details: string;
    added_by: string;
    added_at: string;
  }>;
  timeline: CaseTimelineEventDTO[];
  data_origin: DataOrigin;
}

export interface BlackBoxDossierDTO {
  item_id: string;
  job_title: string;
  company_name: string;
  created_at: string;
  submitted_posting: Record<string, unknown>;
  extracted_details: Record<string, unknown>;
  recruiter_dossier?: RecruiterIdentityDTO | null;
  salary_reality?: Record<string, unknown> | null;
  ai_assessment: {
    prediction: string;
    risk_level: string;
    fraud_risk_score: number;
    model_name: string;
    model_status: string;
    is_demo_fallback: boolean;
    raw_model_score?: number | null;
    explanation: string;
    indicators: Array<{ title: string; severity: string; description: string }>;
  };
  dna_matches: DnaMatchDTO[];
  network_entities: NetworkNodeDTO[];
  external_verification: Array<Record<string, unknown>>;
  community_reports: Array<Record<string, unknown>>;
  case_record?: InvestigationCaseDTO | null;
  audit_timeline: CaseTimelineEventDTO[];
  data_origin: DataOrigin;
}

export interface SalaryBenchmarkEntryDTO {
  benchmark_id: string;
  role_category: string;
  location: string;
  currency: string;
  period: string;
  experience_level: string;
  min_expected: number;
  median_expected: number;
  max_expected: number;
  upper_plausible: number;
  source_name: string;
  collection_date: string;
  is_outdated: boolean;
  data_origin: DataOrigin;
}

export interface EvalSampleDTO {
  sample_id: string;
  job_title: string;
  company_name: string;
  job_description: string;
  expected_label: 'genuine' | 'fraudulent';
  last_predicted_label?: 'genuine' | 'fraudulent' | null;
  last_risk_score?: number | null;
  is_correct?: boolean | null;
  source_analysis_id?: string | null;
  added_at: string;
  data_origin: DataOrigin;
}

export interface DetectionRuleDTO {
  rule_id: string;
  name: string;
  category: string;
  description: string;
  severity: CaseSeverity;
  enabled: boolean;
  score_weight: number;
  keywords: string[];
  updated_at: string;
  history: string[];
}

export interface StudentIncidentDTO {
  incident_id: string;
  category:
    | 'Money sent to suspicious recruiter'
    | 'Identity documents shared'
    | 'OTP disclosed'
    | 'Suspicious links clicked'
    | 'Fake offer letter received'
    | 'Personal banking information shared';
  anonymized_student_ref: string;
  company_or_handle: string;
  priority: CaseSeverity;
  status: 'New' | 'Triaged' | 'Guidance Sent' | 'Closed';
  summary: string;
  guidance_issued?: string | null;
  created_at: string;
  updated_at: string;
  data_origin: DataOrigin;
}

export interface SafetyAlertDTO {
  alert_id: string;
  title: string;
  summary: string;
  severity: CaseSeverity;
  affected_categories: string[];
  supporting_evidence: string;
  status: 'published' | 'archived';
  published_by: string;
  created_at: string;
  updated_at: string;
  data_origin: DataOrigin;
}

export interface RolePolicyDTO {
  role_tier: 'super_admin' | 'admin' | 'moderator' | 'user';
  label: string;
  permissions: Record<string, boolean>;
  updated_at: string;
}

export interface SecurityEventDTO {
  event_id: string;
  actor_email: string;
  event_type: string;
  ip_address: string;
  status: 'success' | 'blocked' | 'alert';
  details: string;
  timestamp: string;
  data_origin: DataOrigin;
}

export interface AuditLogDTO {
  log_id: string;
  actor_id: string;
  actor_name: string;
  action: string;
  target_type: string;
  target_id: string;
  previous_value?: string | null;
  updated_value?: string | null;
  timestamp: string;
}

export async function fetchIntelOverview(params?: { category?: string; days?: number }) {
  try {
    const res = await apiClient.get('/admin/intel/overview', { params });
    return res.data;
  } catch (err) {
    throw formatFastApiError(err);
  }
}

export async function fetchThreatPulse(params?: {
  severity?: string;
  category?: string;
  q?: string;
}): Promise<ThreatPulseResponseDTO> {
  try {
    const res = await apiClient.get<ThreatPulseResponseDTO>('/admin/intel/pulse', { params });
    return res.data;
  } catch (err) {
    throw formatFastApiError(err);
  }
}

export async function markPulseReviewedApi(eventId: string, reviewed = true) {
  try {
    const res = await apiClient.post(
      `/admin/intel/pulse/${encodeURIComponent(eventId)}/review`,
      null,
      { params: { reviewed } }
    );
    return res.data;
  } catch (err) {
    throw formatFastApiError(err);
  }
}

export async function fetchScamNetworkApi(relationship_type?: string): Promise<ScamNetworkResponseDTO> {
  try {
    const res = await apiClient.get<ScamNetworkResponseDTO>('/admin/intel/network', {
      params: relationship_type ? { relationship_type } : undefined,
    });
    return res.data;
  } catch (err) {
    throw formatFastApiError(err);
  }
}

export async function updateNetworkEdgeApi(
  edgeId: string,
  payload: { verification_status: 'confirmed' | 'suspected' | 'unverified'; notes?: string }
) {
  try {
    const res = await apiClient.patch(`/admin/intel/network/edges/${encodeURIComponent(edgeId)}`, payload);
    return res.data;
  } catch (err) {
    throw formatFastApiError(err);
  }
}

export async function fetchDnaClustersApi(): Promise<{
  items: Array<{ id: string; title: string; company: string; risk_score: number; data_origin: DataOrigin }>;
  matches: DnaMatchDTO[];
  disclaimer: string;
}> {
  try {
    const res = await apiClient.get('/admin/intel/dna');
    return res.data;
  } catch (err) {
    throw formatFastApiError(err);
  }
}

export async function compareDnaItemsApi(itemIds: string[]): Promise<DnaComparisonResponseDTO> {
  try {
    const res = await apiClient.post<DnaComparisonResponseDTO>('/admin/intel/dna/compare', {
      item_ids: itemIds,
    });
    return res.data;
  } catch (err) {
    throw formatFastApiError(err);
  }
}

export async function fetchRecruiterIdentitiesApi(): Promise<RecruiterIdentityDTO[]> {
  try {
    const res = await apiClient.get<RecruiterIdentityDTO[]>('/admin/intel/recruiters');
    return res.data;
  } catch (err) {
    throw formatFastApiError(err);
  }
}

export async function updateRecruiterIdentityApi(
  recruiterId: string,
  payload: {
    status?: RecruiterVerificationStatus;
    note?: string;
    evidence_attachment?: string;
    official_careers_page?: string;
  }
): Promise<RecruiterIdentityDTO> {
  try {
    const res = await apiClient.patch<RecruiterIdentityDTO>(
      `/admin/intel/recruiters/${encodeURIComponent(recruiterId)}`,
      payload
    );
    return res.data;
  } catch (err) {
    throw formatFastApiError(err);
  }
}

export async function fetchCasesApi(params?: {
  status_filter?: string;
  severity?: string;
  q?: string;
}): Promise<InvestigationCaseDTO[]> {
  try {
    const res = await apiClient.get<InvestigationCaseDTO[]>('/admin/intel/cases', { params });
    return res.data;
  } catch (err) {
    throw formatFastApiError(err);
  }
}

export async function createCaseApi(payload: {
  job_title: string;
  company_name: string;
  recruiter_email?: string;
  severity: CaseSeverity;
  risk_score: number;
  assigned_investigator: string;
  initial_note?: string;
}): Promise<InvestigationCaseDTO> {
  try {
    const res = await apiClient.post<InvestigationCaseDTO>('/admin/intel/cases', payload);
    return res.data;
  } catch (err) {
    throw formatFastApiError(err);
  }
}

export async function updateCaseApi(
  caseId: string,
  payload: {
    status?: CaseStatus;
    severity?: CaseSeverity;
    assigned_investigator?: string;
    final_decision?: string;
  }
): Promise<InvestigationCaseDTO> {
  try {
    const res = await apiClient.patch<InvestigationCaseDTO>(
      `/admin/intel/cases/${encodeURIComponent(caseId)}`,
      payload
    );
    return res.data;
  } catch (err) {
    throw formatFastApiError(err);
  }
}

export async function addCaseNoteApi(caseId: string, content: string): Promise<InvestigationCaseDTO> {
  try {
    const res = await apiClient.post<InvestigationCaseDTO>(
      `/admin/intel/cases/${encodeURIComponent(caseId)}/notes`,
      { content }
    );
    return res.data;
  } catch (err) {
    throw formatFastApiError(err);
  }
}

export async function addCaseEvidenceApi(
  caseId: string,
  payload: { label: string; source: string; details: string }
): Promise<InvestigationCaseDTO> {
  try {
    const res = await apiClient.post<InvestigationCaseDTO>(
      `/admin/intel/cases/${encodeURIComponent(caseId)}/evidence`,
      payload
    );
    return res.data;
  } catch (err) {
    throw formatFastApiError(err);
  }
}

export async function fetchBlackBoxDossierApi(itemId: string): Promise<BlackBoxDossierDTO> {
  try {
    const res = await apiClient.get<BlackBoxDossierDTO>(
      `/admin/intel/black-box/${encodeURIComponent(itemId)}`
    );
    return res.data;
  } catch (err) {
    throw formatFastApiError(err);
  }
}

export async function fetchAiDecisionsApi() {
  try {
    const res = await apiClient.get('/admin/intel/ai-decisions');
    return res.data;
  } catch (err) {
    throw formatFastApiError(err);
  }
}

export async function reviewAiDecisionApi(
  analysisId: string,
  payload: {
    human_review_status:
      | 'confirmed_correct'
      | 'false_positive'
      | 'false_negative'
      | 'needs_more_evidence'
      | 'pending_review';
    reviewer_note?: string;
    submit_to_eval_dataset?: boolean;
    expected_label?: 'genuine' | 'fraudulent';
  }
) {
  try {
    const res = await apiClient.post(
      `/admin/intel/ai-decisions/${encodeURIComponent(analysisId)}/review`,
      payload
    );
    return res.data;
  } catch (err) {
    throw formatFastApiError(err);
  }
}

export async function fetchSalaryBenchmarksApi(): Promise<SalaryBenchmarkEntryDTO[]> {
  try {
    const res = await apiClient.get<SalaryBenchmarkEntryDTO[]>('/admin/intel/salary-benchmarks');
    return res.data;
  } catch (err) {
    throw formatFastApiError(err);
  }
}

export async function addSalaryBenchmarkApi(payload: {
  role_category: string;
  location: string;
  currency: string;
  period: string;
  experience_level: string;
  min_expected: number;
  median_expected: number;
  max_expected: number;
  upper_plausible: number;
  source_name: string;
}): Promise<SalaryBenchmarkEntryDTO> {
  try {
    const res = await apiClient.post<SalaryBenchmarkEntryDTO>(
      '/admin/intel/salary-benchmarks',
      payload
    );
    return res.data;
  } catch (err) {
    throw formatFastApiError(err);
  }
}

export async function deleteSalaryBenchmarkApi(benchmarkId: string) {
  try {
    await apiClient.delete(`/admin/intel/salary-benchmarks/${encodeURIComponent(benchmarkId)}`);
  } catch (err) {
    throw formatFastApiError(err);
  }
}

export async function fetchSalaryAnomaliesApi() {
  try {
    const res = await apiClient.get('/admin/intel/salary-anomalies');
    return res.data;
  } catch (err) {
    throw formatFastApiError(err);
  }
}

export async function fetchEvalSamplesApi(): Promise<EvalSampleDTO[]> {
  try {
    const res = await apiClient.get<EvalSampleDTO[]>('/admin/intel/evaluations');
    return res.data;
  } catch (err) {
    throw formatFastApiError(err);
  }
}

export async function addEvalSampleApi(payload: {
  job_title: string;
  company_name: string;
  job_description: string;
  expected_label: 'genuine' | 'fraudulent';
}): Promise<EvalSampleDTO> {
  try {
    const res = await apiClient.post<EvalSampleDTO>('/admin/intel/evaluations', payload);
    return res.data;
  } catch (err) {
    throw formatFastApiError(err);
  }
}

export async function runEvaluationSuiteApi() {
  try {
    const res = await apiClient.post('/admin/intel/evaluations/run');
    return res.data;
  } catch (err) {
    throw formatFastApiError(err);
  }
}

export async function fetchThreatForecastingApi() {
  try {
    const res = await apiClient.get('/admin/intel/forecasting');
    return res.data;
  } catch (err) {
    throw formatFastApiError(err);
  }
}

export async function fetchDetectionRulesApi(): Promise<DetectionRuleDTO[]> {
  try {
    const res = await apiClient.get<DetectionRuleDTO[]>('/admin/intel/rules');
    return res.data;
  } catch (err) {
    throw formatFastApiError(err);
  }
}

export async function createDetectionRuleApi(payload: {
  name: string;
  category: string;
  description: string;
  severity: CaseSeverity;
  score_weight: number;
  keywords: string[];
}): Promise<DetectionRuleDTO> {
  try {
    const res = await apiClient.post<DetectionRuleDTO>('/admin/intel/rules', payload);
    return res.data;
  } catch (err) {
    throw formatFastApiError(err);
  }
}

export async function updateDetectionRuleApi(
  ruleId: string,
  payload: { enabled?: boolean; severity?: CaseSeverity; score_weight?: number; keywords?: string[] }
): Promise<DetectionRuleDTO> {
  try {
    const res = await apiClient.patch<DetectionRuleDTO>(
      `/admin/intel/rules/${encodeURIComponent(ruleId)}`,
      payload
    );
    return res.data;
  } catch (err) {
    throw formatFastApiError(err);
  }
}

export async function moderateCommunityReportApi(
  reportId: string,
  payload: {
    action:
      | 'approve'
      | 'reject'
      | 'merge_duplicate'
      | 'flag_spam'
      | 'mark_verified'
      | 'mark_unverified'
      | 'mark_under_investigation'
      | 'publish_alert';
    note?: string;
    merge_target_id?: string;
  }
) {
  try {
    const res = await apiClient.post(
      `/admin/intel/community-reports/${encodeURIComponent(reportId)}/moderate`,
      payload
    );
    return res.data;
  } catch (err) {
    throw formatFastApiError(err);
  }
}

export async function fetchStudentIncidentsApi(): Promise<StudentIncidentDTO[]> {
  try {
    const res = await apiClient.get<StudentIncidentDTO[]>('/admin/intel/incidents');
    return res.data;
  } catch (err) {
    throw formatFastApiError(err);
  }
}

export async function updateStudentIncidentApi(
  incidentId: string,
  payload: {
    priority?: CaseSeverity;
    status?: 'New' | 'Triaged' | 'Guidance Sent' | 'Closed';
    guidance_issued?: string;
  }
): Promise<StudentIncidentDTO> {
  try {
    const res = await apiClient.patch<StudentIncidentDTO>(
      `/admin/intel/incidents/${encodeURIComponent(incidentId)}`,
      payload
    );
    return res.data;
  } catch (err) {
    throw formatFastApiError(err);
  }
}

export async function fetchPublicSafetyAlertsApi(): Promise<SafetyAlertDTO[]> {
  try {
    const res = await apiClient.get<SafetyAlertDTO[]>('/alerts/public');
    return res.data;
  } catch (err) {
    throw formatFastApiError(err);
  }
}

export async function fetchAdminSafetyAlertsApi(): Promise<SafetyAlertDTO[]> {
  try {
    const res = await apiClient.get<SafetyAlertDTO[]>('/admin/intel/alerts');
    return res.data;
  } catch (err) {
    throw formatFastApiError(err);
  }
}

export async function createSafetyAlertApi(payload: {
  title: string;
  summary: string;
  severity: CaseSeverity;
  affected_categories: string[];
  supporting_evidence: string;
}): Promise<SafetyAlertDTO> {
  try {
    const res = await apiClient.post<SafetyAlertDTO>('/admin/intel/alerts', payload);
    return res.data;
  } catch (err) {
    throw formatFastApiError(err);
  }
}

export async function updateSafetyAlertApi(
  alertId: string,
  payload: { title?: string; summary?: string; severity?: CaseSeverity; status?: 'published' | 'archived' }
): Promise<SafetyAlertDTO> {
  try {
    const res = await apiClient.patch<SafetyAlertDTO>(
      `/admin/intel/alerts/${encodeURIComponent(alertId)}`,
      payload
    );
    return res.data;
  } catch (err) {
    throw formatFastApiError(err);
  }
}

export async function fetchSecurityOverviewApi(): Promise<{
  policies: RolePolicyDTO[];
  events: SecurityEventDTO[];
  active_actor: { id: string; role_tier: string };
}> {
  try {
    const res = await apiClient.get('/admin/intel/security');
    return res.data;
  } catch (err) {
    throw formatFastApiError(err);
  }
}

export async function updateSecurityPolicyApi(
  roleTier: string,
  permissions: Record<string, boolean>
): Promise<RolePolicyDTO> {
  try {
    const res = await apiClient.patch<RolePolicyDTO>(
      `/admin/intel/security/policies/${encodeURIComponent(roleTier)}`,
      { permissions }
    );
    return res.data;
  } catch (err) {
    throw formatFastApiError(err);
  }
}

export async function fetchAuditLogsApi(params?: {
  q?: string;
  action?: string;
  limit?: number;
}): Promise<AuditLogDTO[]> {
  try {
    const res = await apiClient.get<AuditLogDTO[]>('/admin/intel/audit-logs', { params });
    return res.data;
  } catch (err) {
    throw formatFastApiError(err);
  }
}

export async function fetchSystemHealthTelemetryApi() {
  try {
    const res = await apiClient.get('/admin/intel/system-health');
    return res.data;
  } catch (err) {
    throw formatFastApiError(err);
  }
}
