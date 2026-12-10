/**
 * Opportunity Analysis Service
 * Provides an async service boundary between UI and the scoring engine / future FastAPI backend.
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
  if (!API_CONFIG.USE_MOCK_ANALYSIS) {
    return apiRequest(API_CONFIG.ENDPOINTS.ANALYZE_OPPORTUNITY, {
      method: 'POST',
      body: JSON.stringify(opportunityInput),
    });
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

export function downloadAnalysisReport(analysis) {
  const lines = [
    '============================================================',
    'SCAMSHIELD AI — INDICATIVE RECRUITMENT RISK REPORT (DEMO)',
    '============================================================',
    `Report ID      : ${analysis.id}`,
    `Analyzed Date  : ${new Date(analysis.analyzedAt).toLocaleString()}`,
    `Job Title      : ${analysis.input.jobTitle}`,
    `Company        : ${analysis.input.companyName}`,
    `Job Type       : ${analysis.input.jobType} (${analysis.input.workMode})`,
    `Location       : ${analysis.input.jobLocation || 'Not specified'}`,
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
