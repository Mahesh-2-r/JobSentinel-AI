/**
 * Opportunity Analysis & Scam Reporting Service
 * Connects to the FastAPI backend by default for real-time scoring & scam reporting,
 * and falls back gracefully to local heuristic mode when offline or in demo mode.
 */

import { ENV } from '@/app/config/env';
import { ApiError, apiRequest } from '@/services/api/client';
import { API_ENDPOINTS } from '@/services/api/endpoints';
import {
  fromBackendAnalysisResponse,
  toBackendJobRequest,
  toBackendReportRequest,
} from '@/services/api/mappers';
import { evaluateOpportunityRisk } from './scoringEngine';

export { downloadAnalysisReport } from '@/features/results/utils/reportExporter';

export const SCANNING_STAGES = [
  'Extracting job information',
  'Checking suspicious keywords',
  'Analysing compensation claims',
  'Evaluating recruiter indicators',
  'Checking application requirements',
  'Generating risk assessment',
];

async function runDemoEvaluation(opportunityInput, onStageChange) {
  const reducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const delay = reducedMotion ? 0 : 140;

  for (let i = 0; i < SCANNING_STAGES.length; i += 1) {
    if (onStageChange) onStageChange(i);
    if (delay > 0) {
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }

  const evaluation = evaluateOpportunityRisk(opportunityInput);
  const id = `scn-${Date.now().toString().slice(-6)}`;

  return {
    id,
    analyzedAt: new Date().toISOString(),
    input: { ...opportunityInput },
    ...evaluation,
    engineSource: 'local-demo',
  };
}

export async function analyzeOpportunity(opportunityInput, onStageChange) {
  if (!opportunityInput || !opportunityInput.jobDescription?.trim()) {
    throw new Error('Job description text is required to run fraud detection.');
  }

  if (ENV.USE_MOCK_ANALYSIS) {
    return runDemoEvaluation(opportunityInput, onStageChange);
  }

  let currentStage = 0;
  if (onStageChange) onStageChange(0);

  const stageTimer = setInterval(() => {
    currentStage = Math.min(currentStage + 1, SCANNING_STAGES.length - 2);
    if (onStageChange) onStageChange(currentStage);
  }, 150);

  try {
    const payload = toBackendJobRequest(opportunityInput);
    const response = await apiRequest(API_ENDPOINTS.ANALYZE, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (!response || typeof response.fraud_risk_score !== 'number') {
      throw new Error('Analysis service returned an invalid response payload.');
    }
    if (onStageChange) onStageChange(SCANNING_STAGES.length - 1);
    return fromBackendAnalysisResponse(response, opportunityInput);
  } catch (err) {
    if (err instanceof ApiError && err.isNetworkError) {
      return runDemoEvaluation(opportunityInput, onStageChange);
    }
    throw err;
  } finally {
    clearInterval(stageTimer);
  }
}

export async function fetchAnalysisByIdFromBackend(analysisId) {
  if (ENV.USE_MOCK_ANALYSIS || !analysisId || analysisId.startsWith('scn-')) {
    return null;
  }
  const response = await apiRequest(API_ENDPOINTS.GET_ANALYSIS_BY_ID(analysisId), {
    method: 'GET',
  });
  return fromBackendAnalysisResponse(response);
}

export async function submitScamReport(reportInput) {
  if (
    !reportInput?.companyName?.trim() ||
    !reportInput?.jobTitle?.trim() ||
    !reportInput?.description?.trim()
  ) {
    throw new Error('Company name, job title, and suspicious activity description are required.');
  }

  if (!ENV.USE_MOCK_ANALYSIS) {
    try {
      const payload = toBackendReportRequest(reportInput);
      const response = await apiRequest(API_ENDPOINTS.REPORTS, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      if (!response || !response.report_id) {
        throw new Error('Scam report submission failed on server.');
      }
      return {
        id: response.report_id,
        submittedAt: response.created_at || new Date().toISOString(),
        status: response.status === 'submitted' ? 'Submitted' : response.status || 'Submitted',
        storageMode: response.storage_mode || 'api',
        ...reportInput,
      };
    } catch (err) {
      if (!(err instanceof ApiError && err.isNetworkError)) {
        throw err;
      }
      // Fall through to local persistence when backend is offline
    }
  }

  return {
    id: `rep-${Date.now().toString().slice(-6)}`,
    submittedAt: new Date().toISOString(),
    status: 'Recorded Locally',
    ...reportInput,
  };
}
