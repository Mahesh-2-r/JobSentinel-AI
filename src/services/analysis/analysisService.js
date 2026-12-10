/**
 * Opportunity Analysis & Scam Reporting Service
 * Provides an async service boundary between UI and the scoring engine / FastAPI backend.
 */

import { API_CONFIG } from '../../config/api';
import { apiRequest } from '../api/apiClient';
import { evaluateOpportunityRisk } from './scoringEngine';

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

  if (!API_CONFIG.USE_MOCK_ANALYSIS) {
    const response = await apiRequest(API_CONFIG.ENDPOINTS.ANALYZE_OPPORTUNITY, {
      method: 'POST',
      body: JSON.stringify(opportunityInput),
    });
    if (!response || typeof response.riskScore !== 'number') {
      throw new Error('Analysis service returned an invalid response payload.');
    }
    return response;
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
  if (!reportInput?.companyName?.trim() || !reportInput?.jobTitle?.trim() || !reportInput?.description?.trim()) {
    throw new Error('Company name, job title, and suspicious activity description are required.');
  }

  if (!API_CONFIG.USE_MOCK_ANALYSIS) {
    const response = await apiRequest(API_CONFIG.ENDPOINTS.SCAM_REPORTS, {
      method: 'POST',
      body: JSON.stringify(reportInput),
    });
    if (!response || !response.id) {
      throw new Error('Scam report submission failed on server.');
    }
    return response;
  }

  await new Promise((resolve) => setTimeout(resolve, 320));

  return {
    id: `rep-${Date.now().toString().slice(-6)}`,
    submittedAt: new Date().toISOString(),
    status: 'Recorded Locally',
    ...reportInput,
  };
}

export function downloadAnalysisReport(analysis) {
  const lines = [
    '============================================================',
    'SCAMSHIELD AI — INDICATIVE RECRUITMENT RISK REPORT',
    '============================================================',
    `Report ID      : ${analysis.id}`,
    `Analyzed Date  : ${new Date(analysis.analyzedAt).toLocaleString()}`,
    `Job Title      : ${analysis.input.jobTitle}`,
    `Company        : ${analysis.input.companyName}`,
    `Job Type       : ${analysis.input.jobType} (${analysis.input.workMode})`,
    `Location       : ${analysis.input.jobLocation || 'Not specified'}`,
    `Job URL        : ${analysis.input.applicationUrl || analysis.input.companyWebsite || 'Not provided'}`,
    `Recruiter      : ${analysis.input.recruiterName || 'N/A'} <${analysis.input.recruiterEmail || 'N/A'}>`,
    `Compensation   : ${analysis.input.salaryAmount || 'Not specified'} (${analysis.input.paymentFrequency})`,
    '------------------------------------------------------------',
    `RISK SCORE     : ${analysis.riskScore} / 100`,
    `RISK CATEGORY  : ${analysis.riskLevel}`,
    '------------------------------------------------------------',
    '',
    'WHY DID SCAMSHIELD AI GIVE THIS SCORE?:',
    ...analysis.explainableReasons.map((r, i) => `  ${i + 1}. ${r}`),
    '',
    'DETECTED INDICATORS:',
    ...analysis.indicators.map(
      (ind) =>
        `  - ${ind.title} [${ind.status} | Severity: ${ind.severity} | +${ind.scoreContribution} pts]\n` +
        `    Explanation       : ${ind.explanation}\n` +
        `    Evidence          : ${ind.evidence}\n` +
        `    Recommended Action: ${ind.recommendedAction}`
    ),
    '',
    'RECOMMENDED ACTIONS:',
    ...analysis.recommendedActions.map((act, i) => `  ${i + 1}. ${act}`),
    '',
    'DISCLAIMER:',
    'AI assessments are indicative and may contain errors. A low-risk result',
    'does not guarantee that an opportunity is genuine. Always independently',
    'verify employers and recruiters.',
    '============================================================',
  ];

  const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `ScamShield-Report-${analysis.id}.txt`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
