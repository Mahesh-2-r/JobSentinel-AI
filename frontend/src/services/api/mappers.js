/**
 * Request/Response Mappers between Frontend camelCase View Models and FastAPI snake_case Schemas.
 */

import { getRiskMeta } from '@/domain/opportunity';

/**
 * Map frontend opportunity form payload -> FastAPI JobAnalysisRequest.
 */
export function toBackendJobRequest(input) {
  return {
    job_title: input.jobTitle?.trim() || '',
    company_name: input.companyName?.trim() || null,
    job_description: [
      input.jobDescription?.trim(),
      input.applicationRequirements?.trim()
        ? `Application Requirements: ${input.applicationRequirements.trim()}`
        : '',
      input.additionalNotes?.trim() ? `Notes: ${input.additionalNotes.trim()}` : '',
    ]
      .filter(Boolean)
      .join('\n\n'),
    recruiter_email: input.recruiterEmail?.trim() || null,
    salary: input.salaryAmount?.trim()
      ? `${input.salaryAmount.trim()} (${input.paymentFrequency || 'Monthly'})`
      : null,
    location: input.jobLocation?.trim() || null,
    employment_type: input.jobType || null,
    experience_required: input.experienceRequired?.trim() || null,
    application_url: input.applicationUrl?.trim() || null,
  };
}

/**
 * Map FastAPI JobAnalysisResponse -> Frontend analysis view model.
 */
export function fromBackendAnalysisResponse(payload, originalInput = {}) {
  const score = Number(payload.fraud_risk_score ?? 0);
  const riskMeta = getRiskMeta(score);

  const indicators = (payload.suspicious_indicators || []).map((ind, idx) => ({
    id: ind.category || `indicator-${idx}`,
    title: ind.label || ind.category || 'Risk Signal',
    status: ind.severity === 'high' ? 'Flagged' : 'Warning',
    severity: ind.severity ? ind.severity.charAt(0).toUpperCase() + ind.severity.slice(1) : 'Medium',
    scoreContribution: Number(ind.score_impact ?? 0),
    explanation: ind.description || '',
    evidence: Array.isArray(ind.evidence) ? ind.evidence.join('; ') : ind.evidence || 'Pattern matched',
    recommendedAction:
      (payload.recommendations && payload.recommendations[idx]) ||
      'Verify employer details through official corporate channels.',
  }));

  return {
    id: payload.analysis_id,
    analyzedAt: payload.created_at || new Date().toISOString(),
    input: {
      ...originalInput,
      jobTitle: originalInput.jobTitle || payload.job_title || '',
      companyName: originalInput.companyName || payload.company_name || '',
    },
    riskScore: score,
    riskLevel: riskMeta.level,
    prediction: payload.prediction,
    indicators,
    explainableReasons: payload.explanation ? [payload.explanation] : [],
    recommendedActions: payload.recommendations || [],
    modelInfo: payload.model_info || null,
    storageMode: payload.storage_mode || 'api',
  };
}
