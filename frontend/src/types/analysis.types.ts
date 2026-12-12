import type { JobScanInput } from './job.types';

export type RiskLevel = 'Low' | 'Medium' | 'High';

export interface HighlightedPhrase {
  id: string;
  phrase: string;
  reason: string;
  severity: RiskLevel;
  category: string;
}

export interface AnalysisIndicator {
  id: string;
  title: string;
  severity: RiskLevel;
  summary: string;
  evidence: string;
}

export interface DataSourceRecord {
  source_name: string;
  source_url?: string | null;
  retrieved_at: string;
  verification_status:
    | 'verified'
    | 'consistent'
    | 'inconsistent'
    | 'unverified'
    | 'unavailable'
    | 'requires_credentials'
    | 'curated_dataset'
    | 'corroborated';
  freshness: string;
  notes?: string | null;
}

export type SalaryComparisonStatus =
  | 'Within Expected Range'
  | 'Above Typical Range'
  | 'Unusually High'
  | 'Below Typical Range'
  | 'Insufficient Benchmark Data';

export type SimpleSalaryAssessmentLabel =
  | 'Within expected range'
  | 'Above expected range'
  | 'Below expected range'
  | 'Insufficient market data';

export interface SalaryBenchmarkRange {
  currency: string;
  period: string;
  display_period_min?: number | null;
  display_period_max?: number | null;
  display_period_unit?: string | null;
  min_expected: number;
  median_expected: number;
  max_expected: number;
  upper_plausible: number;
  geography: string;
  role_matched: string;
  experience_tier: string;
  sample_size?: number | null;
  collection_date: string;
  source_name: string;
  source_url?: string | null;
  methodology?: string | null;
}

export interface WorkingHoursCompensation {
  stated_hours_per_week?: number | null;
  assumed_hours_per_week?: number | null;
  is_hours_assumed?: boolean;
  hours_assumption_note?: string | null;
  hours_source: string;
  effective_hourly_min?: number | null;
  effective_hourly_max?: number | null;
  annualized_min?: number | null;
  annualized_max?: number | null;
  fte_annualized_min?: number | null;
  fte_annualized_max?: number | null;
  currency?: string | null;
}

export interface SalaryRealityResult {
  status: SalaryComparisonStatus;
  simple_assessment?: SimpleSalaryAssessmentLabel | null;
  certainty?: 'High' | 'Moderate' | 'Low';
  short_explanation?: string | null;
  warning_signals?: string[];
  advertised_salary_raw?: string | null;
  parsed_currency?: string | null;
  parsed_period?: string | null;
  parsed_amount_min?: number | null;
  parsed_amount_max?: number | null;
  benchmark?: SalaryBenchmarkRange | null;
  working_hours_compensation?: WorkingHoursCompensation | null;
  anomaly_indicators: string[];
  missing_inputs: string[];
  extracted_context: Record<string, unknown>;
  explanation: string;
  methodology?: string | null;
  sources: DataSourceRecord[];
}

export type TrustEntityType =
  | 'company'
  | 'company_website'
  | 'website_domain'
  | 'recruiter'
  | 'recruiter_email'
  | 'phone_number'
  | 'job_posting'
  | 'public_professional_profile'
  | 'company_registration_record'
  | 'public_fraud_report';

export type TrustVerificationState =
  | 'verified'
  | 'consistent'
  | 'inconsistent'
  | 'unverified'
  | 'suspicious';

export interface TrustGraphNode {
  id: string;
  entity_type: TrustEntityType;
  label: string;
  value?: string | null;
  status: TrustVerificationState;
  evidence: string;
  source_name: string;
  source_url?: string | null;
  retrieved_at?: string | null;
}

export interface TrustGraphEdge {
  id: string;
  source: string;
  target: string;
  relationship: string;
  label: string;
  status: TrustVerificationState;
  evidence: string;
  source_name: string;
}

export type RecruiterCheckStatus =
  | 'Verified'
  | 'Consistent'
  | 'Unverified'
  | 'Suspicious'
  | 'Not checked';

export interface RecruiterVerificationItem {
  key: 'company_identity' | 'recruiter_email' | 'company_website' | 'contact_consistency';
  label: string;
  value?: string | null;
  status: RecruiterCheckStatus;
  explanation: string;
  source_name?: string | null;
  verified_at?: string | null;
}

export interface RecruitmentTrustGraphResult {
  summary: string;
  nodes: TrustGraphNode[];
  edges: TrustGraphEdge[];
  verified_count: number;
  consistent_count: number;
  inconsistent_count: number;
  unverified_count: number;
  suspicious_count: number;
  verification_checks: DataSourceRecord[];
  verification_items?: RecruiterVerificationItem[];
}

export type EvidenceSeverity =
  | 'Informational'
  | 'Low'
  | 'Medium'
  | 'High'
  | 'Critical';

export type EvidenceSignalType =
  | 'direct_evidence'
  | 'suspicious_indicator'
  | 'unverified_information'
  | 'missing_information';

export interface EvidenceItem {
  id: string;
  incident_key?: string | null;
  category: string;
  title: string;
  matched_phrase: string;
  source_field: string;
  source_summary?: string | null;
  applicant_reported?: boolean;
  explanation: string;
  severity: EvidenceSeverity;
  detection_source: string;
  evidence_confidence: string;
  verification_status: string;
  signal_type: EvidenceSignalType;
  recommended_action: string;
}

export interface ScamEvidenceBreakdownResult {
  summary: string;
  direct_evidence_count: number;
  suspicious_indicator_count: number;
  unverified_info_count: number;
  missing_info_count: number;
  categories_triggered: string[];
  items: EvidenceItem[];
}

export interface RecommendedActionPlan {
  proceed_stance:
    | 'proceed_standard_caution'
    | 'proceed_cautiously'
    | 'high_caution_avoid_payment_and_pii';
  headline: string;
  verify_items: string[];
  do_not_share: string[];
  payment_guidance: string;
  employer_verification_steps: string[];
}

export type OverallAssessmentTier =
  | 'Low concern'
  | 'Moderate concern'
  | 'High concern'
  | 'Insufficient information';

export interface ModelAssessmentSummary {
  classification: string;
  assessment_tier?: OverallAssessmentTier;
  is_insufficient_evidence?: boolean;
  uncertainty_note?: string | null;
  model_name: string;
  model_status: string;
  is_demo_fallback: boolean;
  raw_ml_score?: number | null;
  heuristic_risk_score: number;
  composite_risk_score: number;
  risk_score_meaningful: boolean;
  attribution_note: string;
}

export interface ExplainabilitySummary {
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
}

export interface AnalysisResult {
  id: string;
  analyzedAt: string;
  ownerUserId?: string | null;
  parentAnalysisId?: string | null;
  submittedInput?: Partial<JobScanInput> | null;
  input: JobScanInput;
  predictionLabel?: string;
  riskLevel: RiskLevel;
  riskScore: number;
  demoConfidence?: number;
  explanation: string;
  warningSigns: string[];
  highlightedPhrases: HighlightedPhrase[];
  indicators: AnalysisIndicator[];
  recommendations: string[];
  isSimulatedDemo: boolean;
  modelName?: string;
  modelStatus?: string;
  verificationBoundaryNote?: string;
  explainability?: ExplainabilitySummary;
  modelAssessment?: ModelAssessmentSummary | null;
  salaryReality?: SalaryRealityResult | null;
  trustGraph?: RecruitmentTrustGraphResult | null;
  scamEvidence?: ScamEvidenceBreakdownResult | null;
  recommendedActions?: RecommendedActionPlan | null;
  dataSources?: DataSourceRecord[];
}
