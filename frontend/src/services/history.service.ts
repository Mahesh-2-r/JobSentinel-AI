import {
  deleteAnalysisFromApi,
  getWorkspaceScanHistoryFromApi,
  USE_MOCK,
} from '@/services/api';
import { createSeedHistoryRecords } from '@/mocks/history.mock';
import { JOB_SEEKER_SAFETY_TIPS } from '@/mocks/dashboard.mock';
import {
  getActiveScanStorageScope,
  getCachedScans,
  normalizeSubmittedInput,
} from '@/services/job.service';
import type { AnalysisResult } from '@/types/analysis.types';

const HISTORY_STORAGE_PREFIX = 'jobsentinel_scans_v1';

function getHistoryStorageKey(scopeKey?: string | null): string {
  const resolved = scopeKey || getActiveScanStorageScope();
  return `${HISTORY_STORAGE_PREFIX}_${resolved}`;
}

export function getJobSeekerSafetyTips() {
  return JOB_SEEKER_SAFETY_TIPS;
}

export function loadInitialHistoryScans(scopeKey?: string | null): AnalysisResult[] {
  const existing = getCachedScans(scopeKey);
  if (existing.length > 0) {
    return existing;
  }
  if (USE_MOCK) {
    const seeds = createSeedHistoryRecords();
    try {
      localStorage.setItem(getHistoryStorageKey(scopeKey), JSON.stringify(seeds));
    } catch {
      // Ignore storage errors
    }
    return seeds;
  }
  return [];
}

export async function syncUserScanHistoryFromBackend(
  currentScans: AnalysisResult[],
  userId: string
): Promise<AnalysisResult[]> {
  if (USE_MOCK || !userId) return currentScans;

  const response = await getWorkspaceScanHistoryFromApi(50);
  const existingMap = new Map(currentScans.map((item) => [item.id, item]));
  const remoteIds = new Set<string>();

  for (const item of response.items || []) {
    remoteIds.add(item.analysis_id);
    const normalizedInput = normalizeSubmittedInput(
      item.submitted_input as Record<string, unknown> | null | undefined,
      item.job_title,
      item.company_name || ''
    );
    const existing = existingMap.get(item.analysis_id);

    if (!existing) {
      existingMap.set(item.analysis_id, {
        id: item.analysis_id,
        analyzedAt: item.created_at,
        ownerUserId: item.owner_user_id ?? userId,
        parentAnalysisId: item.parent_analysis_id ?? null,
        submittedInput: normalizedInput,
        input: {
          jobTitle: normalizedInput?.jobTitle || item.job_title,
          companyName: normalizedInput?.companyName ?? item.company_name ?? '',
          jobDescription: normalizedInput?.jobDescription || '',
          askedForFee: normalizedInput?.askedForFee || 'unknown',
          ...normalizedInput,
        },
        predictionLabel: item.prediction,
        riskLevel: item.risk_level,
        riskScore: item.fraud_risk_score,
        demoConfidence: item.risk_level === 'High' ? 84 : 72,
        explanation: `Stored backend analysis (${item.indicator_count} indicator(s) recorded).`,
        warningSigns:
          item.indicator_categories.length > 0
            ? item.indicator_categories.map((cat) => cat.replace(/_/g, ' '))
            : ['No major warning signs recorded.'],
        highlightedPhrases: [],
        indicators: [],
        recommendations: [
          'Open the full report to inspect intelligence evidence and sources.',
        ],
        isSimulatedDemo: item.model_status !== 'loaded',
      });
    } else if (normalizedInput && !existing.submittedInput) {
      existingMap.set(item.analysis_id, {
        ...existing,
        parentAnalysisId: existing.parentAnalysisId ?? item.parent_analysis_id ?? null,
        submittedInput: normalizedInput,
      });
    }
  }

  const merged = Array.from(existingMap.values()).sort(
    (a, b) => new Date(b.analyzedAt).getTime() - new Date(a.analyzedAt).getTime()
  );
  try {
    localStorage.setItem(getHistoryStorageKey(userId), JSON.stringify(merged.slice(0, 50)));
  } catch {
    // Ignore storage errors
  }
  return merged;
}

export function removeScanFromStorage(
  id: string,
  currentList: AnalysisResult[],
  scopeKey?: string | null
): AnalysisResult[] {
  const next = currentList.filter((item) => item.id !== id);
  try {
    localStorage.setItem(getHistoryStorageKey(scopeKey), JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
  if (!USE_MOCK && !id.startsWith('demo-')) {
    deleteAnalysisFromApi(id).catch((err) => {
      console.warn('Unable to delete analysis on backend:', err);
    });
  }
  return next;
}
