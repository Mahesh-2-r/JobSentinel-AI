/**
 * Request/Response Mappers between Frontend camelCase View Models and FastAPI snake_case Schemas.
 */

import { getRiskMeta } from '@/domain/opportunity';

function normalizeOptionalUrl(raw) {
  const trimmed = raw?.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^[a-z0-9.-]+\.[a-z]{2,}/i.test(trimmed)) return `https://${trimmed}`;
  return trimmed;
}

function mapCategoryToIndicatorId(category = '') {
  const cat = category.toLowerCase();
  if (cat.includes('fee') || cat.includes('deposit') || cat.includes('payment')) {
    return 'payment_requirements';
  }
  if (cat.includes('recruiter') || cat.includes('channel')) {
    return 'recruiter_authenticity';
  }
  if (cat.includes('salary') || cat.includes('compensation')) {
    return 'salary_anomaly';
  }
  if (cat.includes('requirement') || cat.includes('pii') || cat.includes('personal')) {
    return 'personal_info_requests';
  }
  if (cat.includes('company')) {
    return 'company_verification';
  }
  return 'job_description_patterns';
}

function inferReportReason(reportInput) {
  if (reportInput?.reportReason) return reportInput.reportReason;
  const text = `${reportInput?.description || ''} ${reportInput?.evidenceNotes || ''}`.toLowerCase();
  if (/fee|deposit|pay|transfer|upi|crypto|wallet|charge/.test(text)) return 'asked_for_money';
  if (/whatsapp|telegram|signal|hangout/.test(text)) return 'unsolicited_messaging';
  if (/aadhaar|pan card|passport|ssn|bank account|kyc|otp/.test(text)) return 'identity_theft';
  if (/salary|stipend|lakhs|guarantee|too good/.test(text)) return 'misleading_salary';
  if (/bit\.ly|tinyurl|phish|login|form link/.test(text) || reportInput?.jobUrl) return 'phishing_link';
  return 'fake_company';
}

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
      input.workHours?.trim() ? `Work Hours: ${input.workHours.trim()}` : '',
      input.recruitmentPlatform?.trim()
        ? `Platform: ${input.recruitmentPlatform.trim()}`
        : '',
      input.recruiterContact?.trim()
        ? `Recruiter Contact: ${input.recruiterContact.trim()}`
        : '',
      input.additionalNotes?.trim() ? `Notes: ${input.additionalNotes.trim()}` : '',
    ]
      .filter(Boolean)
      .join('\n\n'),
    recruiter_email: input.recruiterEmail?.trim() || null,
    salary: input.salaryAmount?.trim()
      ? `${input.salaryAmount.trim()} (${input.paymentFrequency || 'Monthly'})`
      : null,
    location: input.jobLocation?.trim() || input.workMode?.trim() || null,
    employment_type: input.jobType || null,
    experience_required: input.experienceRequired?.trim() || null,
    application_url: normalizeOptionalUrl(input.applicationUrl),
  };
}

/**
 * Map frontend scam report form payload -> FastAPI ReportCreateRequest.
 */
export function toBackendReportRequest(reportInput) {
  return {
    analysis_id: reportInput.analysisId || null,
    job_title: reportInput.jobTitle?.trim() || '',
    company_name: reportInput.companyName?.trim() || null,
    recruiter_email: reportInput.recruiterEmail?.trim() || null,
    application_url: normalizeOptionalUrl(reportInput.jobUrl),
    report_reason: inferReportReason(reportInput),
    details: [
      reportInput.description?.trim(),
      reportInput.recruiterName?.trim() ? `Recruiter: ${reportInput.recruiterName.trim()}` : '',
      reportInput.contactInfo?.trim() ? `Contact: ${reportInput.contactInfo.trim()}` : '',
      reportInput.evidenceNotes?.trim() ? `Evidence: ${reportInput.evidenceNotes.trim()}` : '',
      reportInput.attachmentName?.trim() ? `Attachment: ${reportInput.attachmentName.trim()}` : '',
    ]
      .filter(Boolean)
      .join('\n'),
    reporter_role: reportInput.reporterRole || 'student',
  };
}

/**
 * Map FastAPI JobAnalysisResponse -> Frontend analysis view model.
 */
export function fromBackendAnalysisResponse(payload, originalInput = {}) {
  const score = Number(payload.fraud_risk_score ?? 0);
  const riskMeta = getRiskMeta(score);

  const indicators = (payload.suspicious_indicators || []).map((ind, idx) => {
    const categoryId = mapCategoryToIndicatorId(ind.category || ind.code || '');
    return {
      id: `${categoryId}-${idx}`,
      categoryId,
      title: ind.title || ind.category || 'Risk Signal',
    status: ind.severity === 'high' ? 'Flagged' : ind.severity === 'medium' ? 'Warning' : 'Signal',
    severity: ind.severity ? ind.severity.charAt(0).toUpperCase() + ind.severity.slice(1) : 'Medium',
    scoreContribution: Number(ind.score_impact ?? 0),
    explanation: ind.description || '',
    evidence: Array.isArray(ind.evidence)
      ? ind.evidence.join('; ')
      : ind.evidence || 'Pattern detected by FastAPI analyzer',
    recommendedAction:
      (payload.recommendations && payload.recommendations[idx]) ||
      'Verify employer details through official corporate channels.',
    };
  });

  const sumBy = (targetId, max) =>
    Math.min(
      max,
      indicators
        .filter((i) => (i.categoryId || i.id) === targetId)
        .reduce((acc, item) => acc + (item.scoreContribution || 0), 0)
    );

  const riskBreakdown = [
    { category: 'Payment Demands', score: sumBy('payment_requirements', 28), max: 28 },
    { category: 'Recruiter Info', score: sumBy('recruiter_authenticity', 22), max: 22 },
    { category: 'Compensation', score: sumBy('salary_anomaly', 18), max: 18 },
    { category: 'Personal Info', score: sumBy('personal_info_requests', 15), max: 15 },
    { category: 'Job Description', score: sumBy('job_description_patterns', 10), max: 10 },
    { category: 'Company Info', score: sumBy('company_verification', 10), max: 10 },
  ];

  const explainableReasons = [];
  if (payload.explanation) explainableReasons.push(payload.explanation);
  if (Array.isArray(payload.explainability?.top_features)) {
    payload.explainability.top_features.forEach((feat) => {
      if (feat?.description && !explainableReasons.includes(feat.description)) {
        explainableReasons.push(feat.description);
      }
    });
  }

  return {
    id: payload.analysis_id,
    analyzedAt: payload.created_at || new Date().toISOString(),
    input: {
      jobType: 'Opportunity',
      workMode: 'Remote',
      ...originalInput,
      jobTitle: originalInput.jobTitle || payload.job_title || '',
      companyName: originalInput.companyName || payload.company_name || 'Unspecified',
    },
    riskScore: score,
    riskLevel: riskMeta.level,
    prediction: payload.prediction,
    indicators,
    riskBreakdown,
    explainableReasons,
    recommendedActions: payload.recommendations || [],
    modelInfo: payload.model_info || null,
    modelName: payload.model_name,
    modelStatus: payload.model_status,
    verificationBoundaryNote: payload.verification_boundary_note || '',
    storageMode: payload.storage_mode || 'api',
    isDemoSimulation: Boolean(payload.model_info?.is_demo_fallback ?? false),
    engineSource: 'backend-api',
  };
}
