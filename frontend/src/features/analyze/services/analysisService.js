/**
 * Opportunity Analysis Service
 * Dispatches analysis to the FastAPI backend when enabled, or runs local heuristic scoring in demo mode.
 */

import { ENV } from '@/app/config/env';
import { apiRequest } from '@/services/api/client';
import { API_ENDPOINTS } from '@/services/api/endpoints';
import { fromBackendAnalysisResponse, toBackendJobRequest } from '@/services/api/mappers';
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
  if (!ENV.USE_MOCK_ANALYSIS) {
    if (onStageChange) onStageChange(0);
    const payload = toBackendJobRequest(opportunityInput);
    const response = await apiRequest(API_ENDPOINTS.ANALYZE, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (onStageChange) onStageChange(SCANNING_STAGES.length - 1);
    return fromBackendAnalysisResponse(response, opportunityInput);
  }

  for (let i = 0; i < SCANNING_STAGES.length; i += 1) {
    if (onStageChange) onStageChange(i);
    await new Promise((resolve) => setTimeout(resolve, 420));
  }

  const evaluation = evaluateOpportunityRisk(opportunityInput);
  const id = `scn-${Date.now().toString().slice(-6)}`;

  return {
    id,
    analyzedAt: new Date().toISOString(),
    input: opportunityInput,
    ...evaluation,
  };
}
