/**
 * Opportunity Analysis & Scam Reporting Service
 * Dispatches analysis and scam reports to the FastAPI backend when enabled,
 * or runs local heuristic scoring in demo mode.
 */

import { ENV } from '@/app/config/env';
import { apiRequest } from '@/services/api/client';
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

export async function analyzeOpportunity(opportunityInput, onStageChange) {
  if (!opportunityInput || !opportunityInput.jobDescription?.trim()) {
    throw new Error('Job description text is required to run fraud detection.');
  }

  if (!ENV.USE_MOCK_ANALYSIS) {
    const payload = toBackendJobRequest(opportunityInput);
    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const stepDelay = reducedMotion ? 0 : 190;

    let failed = false;
    const apiPromise = apiRequest(API_ENDPOINTS.ANALYZE, {
      method: 'POST',
      body: JSON.stringify(payload),
    }).catch((err) => {
      failed = true;
      throw err;
    });

    const stagePromise = (async () => {
      for (let i = 0; i < SCANNING_STAGES.length - 1; i += 1) {
        if (failed) return;
        if (onStageChange) onStageChange(i);
        if (stepDelay > 0) {
          await new Promise((resolve) => setTimeout(resolve, stepDelay));
        }
      }
    })();

    const [response] = await Promise.all([apiPromise, stagePromise]);
    if (!response || typeof response.fraud_risk_score !== 'number') {
      throw new Error('Analysis service returned an invalid response payload.');
    }
    if (onStageChange) onStageChange(SCANNING_STAGES.length - 1);
    if (!reducedMotion) {
      await new Promise((resolve) => setTimeout(resolve, 220));
    }
    return fromBackendAnalysisResponse(response, opportunityInput);
  }

  for (let i = 0; i < SCANNING_STAGES.length; i += 1) {
    if (onStageChange) onStageChange(i);
    await new Promise((resolve) => setTimeout(resolve, 360));
  }

  const evaluation = evaluateOpportunityRisk(opportunityInput);
  const id = `scn-${Date.now().toString().slice(-6)}`;

  return {
    id,
    analyzedAt: new Date().toISOString(),
    input: { ...opportunityInput },
    ...evaluation,
  };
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
  }

  await new Promise((resolve) => setTimeout(resolve, 320));

  return {
    id: `rep-${Date.now().toString().slice(-6)}`,
    submittedAt: new Date().toISOString(),
    status: 'Recorded Locally',
    ...reportInput,
  };
}
