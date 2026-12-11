import {
  getAnalysisByIdFromApi,
  postAnalyzeJobToApi,
  rescanJobViaApi,
  USE_MOCK,
  type BackendAnalysisResponseDTO,
} from '@/services/api';
import { SAMPLE_JOB_PRESETS, type SampleJobPreset } from '@/mocks/jobs.mock';
import { runSimulatedAnalysis } from '@/mocks/analysis.mock';
import type {
  AnalysisIndicator,
  AnalysisResult,
  HighlightedPhrase,
  RiskLevel,
} from '@/types/analysis.types';
import type {
  CommunicationChannelOption,
  FeeQuestionAnswer,
  GuaranteedEmploymentOption,
  IdentityDocQuestionAnswer,
  InterviewConductedOption,
  JobScanInput,
  SalaryPeriodOption,
  SubmissionMode,
  WorkModeOption,
} from '@/types/job.types';

const STORAGE_KEY_SCANS_PREFIX = 'jobsentinel_scans_v1';
const AUTH_SESSION_STORAGE_KEY = 'jobsentinel_auth_session_v1';

export type { SampleJobPreset };

export function getSampleJobPresets(): SampleJobPreset[] {
  return SAMPLE_JOB_PRESETS;
}

export function getActiveScanStorageScope(): string {
  try {
    const raw =
      localStorage.getItem(AUTH_SESSION_STORAGE_KEY) ||
      sessionStorage.getItem(AUTH_SESSION_STORAGE_KEY);
    if (!raw) return 'guest';
    const parsed = JSON.parse(raw) as { isAuthenticated?: boolean; userId?: string | null };
    if (parsed?.isAuthenticated && parsed.userId) {
      return parsed.userId;
    }
  } catch {
    // Ignore storage read errors
  }
  return 'guest';
}

function getScopedScanKey(scopeKey?: string | null): string {
  const resolved = scopeKey || getActiveScanStorageScope();
  return `${STORAGE_KEY_SCANS_PREFIX}_${resolved}`;
}

function readStoredScans(scopeKey?: string | null): AnalysisResult[] {
  try {
    const raw = localStorage.getItem(getScopedScanKey(scopeKey));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeStoredScans(list: AnalysisResult[], scopeKey?: string | null): void {
  try {
    localStorage.setItem(getScopedScanKey(scopeKey), JSON.stringify(list.slice(0, 50)));
  } catch {
    // Ignore storage quota errors
  }
}

export function getCachedScans(scopeKey?: string | null): AnalysisResult[] {
  return readStoredScans(scopeKey);
}

export function cacheScanResult(result: AnalysisResult, scopeKey?: string | null): void {
  const effectiveScope = scopeKey ?? result.ownerUserId ?? getActiveScanStorageScope();
  const existing = readStoredScans(effectiveScope).filter((item) => item.id !== result.id);
  writeStoredScans([result, ...existing], effectiveScope);
}

export function normalizeSubmittedInput(
  raw: Record<string, unknown> | null | undefined,
  fallbackTitle = '',
  fallbackCompany = ''
): Partial<JobScanInput> | null {
  if (!raw || typeof raw !== 'object') return null;
  const rawSkills = raw.requiredSkills;
  const skillsStr = Array.isArray(rawSkills)
    ? rawSkills.filter((s): s is string => typeof s === 'string').join(', ')
    : typeof rawSkills === 'string'
      ? rawSkills
      : '';

  return {
    jobTitle: typeof raw.jobTitle === 'string' ? raw.jobTitle : fallbackTitle,
    companyName: typeof raw.companyName === 'string' ? raw.companyName : fallbackCompany,
    jobDescription: typeof raw.jobDescription === 'string' ? raw.jobDescription : '',
    jobUrl: typeof raw.jobUrl === 'string' ? raw.jobUrl : '',
    companyWebsite: typeof raw.companyWebsite === 'string' ? raw.companyWebsite : '',
    location: typeof raw.location === 'string' ? raw.location : '',
    employmentType: typeof raw.employmentType === 'string' ? raw.employmentType : '',
    salaryOffered: typeof raw.salaryOffered === 'string' ? raw.salaryOffered : '',
    salaryPeriod: (typeof raw.salaryPeriod === 'string' ? raw.salaryPeriod : '') as SalaryPeriodOption,
    workingHoursPerWeek:
      typeof raw.workingHoursPerWeek === 'number' ? raw.workingHoursPerWeek : '',
    recruiterName: typeof raw.recruiterName === 'string' ? raw.recruiterName : '',
    recruiterEmail: typeof raw.recruiterEmail === 'string' ? raw.recruiterEmail : '',
    recruiterPhone: typeof raw.recruiterPhone === 'string' ? raw.recruiterPhone : '',
    industry: typeof raw.industry === 'string' ? raw.industry : '',
    workMode: (typeof raw.workMode === 'string' ? raw.workMode : '') as WorkModeOption,
    experienceRequired: typeof raw.experienceRequired === 'string' ? raw.experienceRequired : '',
    requiredSkills: skillsStr,
    educationRequired: typeof raw.educationRequired === 'string' ? raw.educationRequired : '',
    companySize: typeof raw.companySize === 'string' ? raw.companySize : '',
    benefits: typeof raw.benefits === 'string' ? raw.benefits : '',
    askedForFee: (typeof raw.askedForFee === 'string' ? raw.askedForFee : 'unknown') as FeeQuestionAnswer,
    identityDocsRequested: (typeof raw.identityDocsRequested === 'string'
      ? raw.identityDocsRequested
      : 'unknown') as IdentityDocQuestionAnswer,
    communicationChannel: (typeof raw.communicationChannel === 'string'
      ? raw.communicationChannel
      : 'unknown') as CommunicationChannelOption,
    interviewConducted: (typeof raw.interviewConducted === 'string'
      ? raw.interviewConducted
      : 'unknown') as InterviewConductedOption,
    guaranteedEmployment: (typeof raw.guaranteedEmployment === 'string'
      ? raw.guaranteedEmployment
      : 'unknown') as GuaranteedEmploymentOption,
    submissionMode: (raw.submissionMode === 'url' ? 'url' : 'paste') as SubmissionMode,
  };
}

function mapSeverity(raw?: string): RiskLevel {
  const norm = (raw || '').toLowerCase();
  if (norm === 'high') return 'High';
  if (norm === 'medium') return 'Medium';
  return 'Low';
}

function findMatchInOriginalText(originalText: string, candidate?: string | null): string | null {
  if (!originalText || !candidate) return null;
  const trimmed = candidate.trim();
  if (!trimmed || trimmed.length < 3) return null;
  const idx = originalText.toLowerCase().indexOf(trimmed.toLowerCase());
  if (idx === -1) return null;
  return originalText.slice(idx, idx + trimmed.length);
}

function mapBackendResponseToAnalysisResult(
  dto: BackendAnalysisResponseDTO,
  originalInput?: JobScanInput
): AnalysisResult {
  const riskLevel: RiskLevel =
    dto.risk_level === 'High' || dto.risk_level === 'Medium' ? dto.risk_level : 'Low';
  const description = originalInput?.jobDescription || '';

  const highlightedPhrases: HighlightedPhrase[] = [];
  const seenPhrases = new Set<string>();

  const indicators: AnalysisIndicator[] = (dto.suspicious_indicators || []).map((ind, idx) => {
    const sev = mapSeverity(ind.severity);
    const matchedPhrase = findMatchInOriginalText(description, ind.evidence);
    if (matchedPhrase && !seenPhrases.has(matchedPhrase.toLowerCase())) {
      seenPhrases.add(matchedPhrase.toLowerCase());
      highlightedPhrases.push({
        id: ind.code || `phrase-${idx}`,
        phrase: matchedPhrase,
        reason: ind.description || ind.title,
        severity: sev,
        category: ind.title || ind.category,
      });
    }

    return {
      id: ind.code || `ind-${idx}`,
      title: ind.title,
      severity: sev,
      summary: ind.description,
      evidence: ind.evidence || 'Pattern matched by analyzer',
    };
  });

  const warningSigns =
    indicators.length > 0
      ? indicators.map((i) => `${i.title}: ${i.summary}`)
      : ['No obvious fraud patterns were detected in the submitted details.'];

  const rawModelScore = dto.model_info?.raw_model_score;
  const demoConfidence =
    typeof rawModelScore === 'number'
      ? Math.round(Math.max(rawModelScore, 1 - rawModelScore) * 100)
      : Math.min(92, Math.max(58, dto.fraud_risk_score >= 60 ? 84 : 72));

  const normalizedSubmitted = normalizeSubmittedInput(
    dto.submitted_input as Record<string, unknown> | null | undefined,
    dto.job_title,
    dto.company_name || ''
  );

  const effectiveInput: JobScanInput = originalInput
    ? {
        ...normalizedSubmitted,
        ...originalInput,
      }
    : {
        jobTitle: normalizedSubmitted?.jobTitle || dto.job_title,
        companyName: normalizedSubmitted?.companyName ?? dto.company_name ?? '',
        jobDescription: normalizedSubmitted?.jobDescription || '',
        askedForFee: normalizedSubmitted?.askedForFee || 'unknown',
        ...normalizedSubmitted,
      };

  return {
    id: dto.analysis_id,
    analyzedAt: dto.created_at || new Date().toISOString(),
    ownerUserId: dto.owner_user_id ?? null,
    parentAnalysisId: dto.parent_analysis_id ?? null,
    submittedInput: normalizedSubmitted,
    input: effectiveInput,
    predictionLabel: dto.prediction,
    riskLevel,
    riskScore: dto.fraud_risk_score,
    demoConfidence,
    explanation: dto.explanation,
    warningSigns,
    highlightedPhrases,
    indicators:
      indicators.length > 0
        ? indicators
        : [
            {
              id: 'clean-backend',
              title: 'No Risk Patterns Triggered',
              severity: 'Low',
              summary:
                dto.verification_boundary_note ||
                'No automated warning signs were triggered, though independent verification is advised.',
              evidence: '0 flagged indicators',
            },
          ],
    recommendations: dto.recommendations || [],
    isSimulatedDemo: dto.model_info?.is_demo_fallback ?? dto.model_status !== 'loaded',
    modelName: dto.model_name,
    modelStatus: dto.model_status,
    verificationBoundaryNote: dto.verification_boundary_note,
    explainability: dto.explainability,
    modelAssessment: dto.model_assessment ?? null,
    salaryReality: dto.salary_reality ?? null,
    trustGraph: dto.trust_graph ?? null,
    scamEvidence: dto.scam_evidence ?? null,
    recommendedActions: dto.recommended_actions ?? null,
    dataSources: dto.data_sources ?? [],
  };
}

export const SCANNING_STAGES = [
  'Validating posting metadata & Adaption ML input',
  'Running Adaption classification & explainability',
  'Benchmarking salary reality & working hours',
  'Building Recruitment Trust Graph & checking reports',
  'Categorizing Scam Evidence & safety actions',
];

export async function analyzeJobOpportunity(
  input: JobScanInput,
  onStageChange?: (stageIndex: number) => void,
  rescanAnalysisId?: string | null
): Promise<AnalysisResult> {
  if (USE_MOCK) {
    for (let i = 0; i < SCANNING_STAGES.length; i += 1) {
      onStageChange?.(i);
      await new Promise((resolve) => setTimeout(resolve, 200));
    }
    const simulated = runSimulatedAnalysis(input);
    cacheScanResult(simulated);
    return simulated;
  }

  let step = 0;
  onStageChange?.(0);
  const timer = setInterval(() => {
    step = Math.min(step + 1, SCANNING_STAGES.length - 2);
    onStageChange?.(step);
  }, 180);

  try {
    const dto = rescanAnalysisId
      ? await rescanJobViaApi(rescanAnalysisId, input)
      : await postAnalyzeJobToApi(input);
    onStageChange?.(SCANNING_STAGES.length - 1);
    const result = mapBackendResponseToAnalysisResult(dto, input);
    cacheScanResult(result, dto.owner_user_id ?? getActiveScanStorageScope());
    return result;
  } finally {
    clearInterval(timer);
  }
}

export async function analyzeJobViaApi(input: JobScanInput): Promise<{
  result: AnalysisResult;
  modelName: string;
  modelStatus: string;
  isDemoFallback: boolean;
}> {
  const dto = await postAnalyzeJobToApi(input);
  const result = mapBackendResponseToAnalysisResult(dto, input);
  cacheScanResult(result);
  return {
    result,
    modelName: dto.model_name,
    modelStatus: dto.model_status,
    isDemoFallback: dto.model_info?.is_demo_fallback ?? dto.model_status !== 'loaded',
  };
}

export async function fetchAnalysisResultById(id: string): Promise<AnalysisResult | null> {
  const cached = readStoredScans().find((item) => item.id === id);
  if (cached && (USE_MOCK || cached.salaryReality !== undefined)) {
    return cached;
  }

  if (USE_MOCK) {
    return cached ?? null;
  }

  try {
    const dto = await getAnalysisByIdFromApi(id);
    const mapped = mapBackendResponseToAnalysisResult(dto, cached?.input);
    cacheScanResult(mapped);
    return mapped;
  } catch (err) {
    if (cached) {
      return cached;
    }
    throw err;
  }
}
