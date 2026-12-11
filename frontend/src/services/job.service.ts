import {
  getAnalysisByIdFromApi,
  postAnalyzeJobToApi,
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
import type { JobScanInput } from '@/types/job.types';

const STORAGE_KEY_SCANS = 'jobsentinel_scans_v1';

export type { SampleJobPreset };

export function getSampleJobPresets(): SampleJobPreset[] {
  return SAMPLE_JOB_PRESETS;
}

function readStoredScans(): AnalysisResult[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_SCANS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeStoredScans(list: AnalysisResult[]): void {
  try {
    localStorage.setItem(STORAGE_KEY_SCANS, JSON.stringify(list.slice(0, 50)));
  } catch {
    // Ignore storage quota errors
  }
}

export function getCachedScans(): AnalysisResult[] {
  return readStoredScans();
}

export function cacheScanResult(result: AnalysisResult): void {
  const existing = readStoredScans().filter((item) => item.id !== result.id);
  writeStoredScans([result, ...existing]);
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

  return {
    id: dto.analysis_id,
    analyzedAt: dto.created_at || new Date().toISOString(),
    input: originalInput || {
      jobTitle: dto.job_title,
      companyName: dto.company_name || 'Unspecified',
      jobDescription: '',
      askedForFee: 'no',
    },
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
  };
}

export const SCANNING_STAGES = [
  'Validating job posting metadata',
  'Scanning description for suspicious phrases',
  'Evaluating compensation & fee demands',
  'Inspecting recruiter email & domain consistency',
  'Generating Low / Medium / High Risk assessment',
];

export async function analyzeJobOpportunity(
  input: JobScanInput,
  onStageChange?: (stageIndex: number) => void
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
    const dto = await postAnalyzeJobToApi(input);
    onStageChange?.(SCANNING_STAGES.length - 1);
    const result = mapBackendResponseToAnalysisResult(dto, input);
    cacheScanResult(result);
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
  if (cached) {
    return cached;
  }

  if (USE_MOCK) {
    return null;
  }

  const dto = await getAnalysisByIdFromApi(id);
  const mapped = mapBackendResponseToAnalysisResult(dto);
  cacheScanResult(mapped);
  return mapped;
}
