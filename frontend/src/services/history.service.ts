import {
  deleteAnalysisFromApi,
  getDashboardHistoryFromApi,
  USE_MOCK,
} from '@/services/api';
import { createSeedHistoryRecords } from '@/mocks/history.mock';
import { JOB_SEEKER_SAFETY_TIPS } from '@/mocks/dashboard.mock';
import { getCachedScans } from '@/services/job.service';
import type { AnalysisResult } from '@/types/analysis.types';

const HISTORY_STORAGE_KEY = 'jobsentinel_scans_v1';

export function getJobSeekerSafetyTips() {
  return JOB_SEEKER_SAFETY_TIPS;
}

export function loadInitialHistoryScans(): AnalysisResult[] {
  const existing = getCachedScans();
  if (existing.length > 0) {
    return existing;
  }
  if (USE_MOCK) {
    const seeds = createSeedHistoryRecords();
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(seeds));
    } catch {
      // Ignore storage errors
    }
    return seeds;
  }
  return [];
}

export async function syncHistoryFromBackend(
  currentScans: AnalysisResult[]
): Promise<AnalysisResult[]> {
  if (USE_MOCK) return currentScans;

  const response = await getDashboardHistoryFromApi(50);
  const existingMap = new Map(currentScans.map((item) => [item.id, item]));

  for (const item of response.items || []) {
    if (!existingMap.has(item.analysis_id)) {
      existingMap.set(item.analysis_id, {
        id: item.analysis_id,
        analyzedAt: item.created_at,
        input: {
          jobTitle: item.job_title,
          companyName: item.company_name || 'Unspecified',
          jobDescription: '',
          askedForFee: 'no',
        },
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
          'Open the full report or run a fresh detailed scan to inspect phrase highlights.',
        ],
        isSimulatedDemo: item.model_status !== 'loaded',
      });
    }
  }

  const merged = Array.from(existingMap.values()).sort(
    (a, b) => new Date(b.analyzedAt).getTime() - new Date(a.analyzedAt).getTime()
  );
  try {
    localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(merged.slice(0, 50)));
  } catch {
    // Ignore storage errors
  }
  return merged;
}

export function removeScanFromStorage(id: string, currentList: AnalysisResult[]): AnalysisResult[] {
  const next = currentList.filter((item) => item.id !== id);
  try {
    localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
  // FIXED: Sync scan deletions with FastAPI backend when live API mode is enabled.
  if (!USE_MOCK && !id.startsWith('demo-')) {
    deleteAnalysisFromApi(id).catch((err) => {
      console.warn('Unable to delete analysis on backend:', err);
    });
  }
  return next;
}
