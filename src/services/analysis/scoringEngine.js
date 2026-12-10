/**
 * Centralized Heuristic Scoring Engine (Demo / Simulated Mode)
 * ------------------------------------------------------------
 * Isolates all rule-based risk evaluation logic so that a trained
 * FastAPI ML/NLP pipeline can replace it without modifying UI components.
 *
 * DISCLAIMER: Results are indicative heuristic signals, NOT guarantees
 * of fraud or legitimacy, and do NOT perform live domain/company verification.
 */

import { getRiskMeta, SEVERITY_LEVELS } from '../../models/opportunity';

const FREE_EMAIL_DOMAINS = [
  'gmail.com',
  'yahoo.com',
  'outlook.com',
  'hotmail.com',
  'protonmail.com',
  'rediffmail.com',
  'icloud.com',
  'aol.com',
  'mail.com',
  'yandex.com',
];

const PAYMENT_KEYWORDS = [
  'registration fee',
  'security deposit',
  'training fee',
  'processing fee',
  'kit fee',
  'laptop fee',
  'refundable deposit',
  'pay to apply',
  'upi',
  'gpay',
  'phonepe',
  'paytm',
  'wire transfer',
  'crypto',
  'bitcoin',
  'gift card',
  'application fee',
  'certificate fee',
  'joining fee',
  'verification fee',
];

const SENSITIVE_INFO_KEYWORDS = [
  'aadhaar',
  'aadhar',
  'pan card',
  'ssn',
  'social security',
  'bank account',
  'routing number',
  'credit card',
  'debit card',
  'cvv',
  'otp',
  'passport copy',
  'mother maiden',
  'pin number',
  'netbanking',
];

const URGENCY_AND_GUARANTEE_PATTERNS = [
  '100% job guarantee',
  '100% placement',
  'guaranteed selection',
  'no interview',
  'direct joining',
  'instant offer',
  'limited slots',
  'urgent hiring',
  'apply within 2 hours',
  'earn from day 1',
  'no skills required',
  'easy money',
  'make money fast',
  'work 1 hour',
  'daily payout',
];

const MESSAGING_PLATFORM_SIGNALS = [
  'whatsapp',
  'telegram',
  'signal',
  'dm on',
  't.me/',
  'wa.me/',
];

const SHORT_LINK_DOMAINS = ['bit.ly', 'tinyurl.com', 't.co', 'goo.gl', 'rb.gy', 'cutt.ly', 'is.gd'];

function extractDomain(emailOrUrl = '') {
  const cleaned = emailOrUrl.trim().toLowerCase();
  if (!cleaned) return '';
  if (cleaned.includes('@')) {
    return cleaned.split('@')[1] || '';
  }
  try {
    const withProtocol = cleaned.startsWith('http') ? cleaned : `https://${cleaned}`;
    return new URL(withProtocol).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

function findMatchingKeywords(text, list) {
  const lower = text.toLowerCase();
  return list.filter((kw) => lower.includes(kw));
}

function parseNumericSalary(salaryText = '') {
  const cleaned = salaryText.replace(/,/g, '');
  const matches = cleaned.match(/\d+(\.\d+)?/g);
  if (!matches) return null;
  const nums = matches.map(Number).filter((n) => !Number.isNaN(n));
  if (nums.length === 0) return null;
  let value = Math.max(...nums);
  const lower = salaryText.toLowerCase();
  if (lower.includes('lpa') || lower.includes('lac') || lower.includes('lakh')) {
    value *= 100000;
  } else if (lower.includes('k') && value < 1000) {
    value *= 1000;
  }
  return value;
}

/**
 * Evaluate submitted opportunity details and return a structured AnalysisResult.
 */
export function evaluateOpportunityRisk(input) {
  const combinedText = [
    input.jobTitle,
    input.jobDescription,
    input.applicationRequirements,
    input.additionalNotes,
    input.salaryAmount,
    input.workHours,
  ]
    .filter(Boolean)
    .join(' ');

  const explanations = [];
  const indicators = [];

  // 1. Payment Requirements (Max 28 pts)
  const paymentHits = findMatchingKeywords(combinedText, PAYMENT_KEYWORDS);
  let paymentScore = 0;
  if (paymentHits.length > 0) {
    paymentScore = Math.min(28, 19 + paymentHits.length * 5);
    indicators.push({
      id: 'payment_requirements',
      title: 'Payment Requirements',
      status: 'Fee Demand Detected',
      severity: SEVERITY_LEVELS.HIGH,
      scoreContribution: paymentScore,
      explanation:
        'An upfront registration fee, deposit, or payment channel was mentioned in the job or application requirements.',
      evidence: `Matched terms: ${paymentHits.slice(0, 4).map((t) => `"${t}"`).join(', ')}`,
      recommendedAction:
        'Never pay registration, training, or equipment fees. Legitimate employers do not charge candidates to apply or onboard.',
    });
    explanations.push(
      `An upfront fee or payment requirement (${paymentHits.slice(0, 3).join(', ')}) was detected. Legitimate employers generally do not require candidates to pay recruitment fees.`
    );
  } else {
    indicators.push({
      id: 'payment_requirements',
      title: 'Payment Requirements',
      status: 'No Fee Signals',
      severity: SEVERITY_LEVELS.NONE,
      scoreContribution: 0,
      explanation: 'No explicit fee, deposit, or payment keywords were found in the submitted text.',
      evidence: 'Scanned job description and application requirements; 0 payment keywords matched.',
      recommendedAction:
        'Remain vigilant if a recruiter later introduces fees over phone, email, or messaging apps.',
    });
  }

  // 2. Recruiter Authenticity (Max 22 pts)
  const recruiterDomain = extractDomain(input.recruiterEmail);
  const companyDomain = extractDomain(input.companyWebsite);
  const messagingHits = findMatchingKeywords(
    `${combinedText} ${input.recruitmentPlatform || ''} ${input.applicationUrl || ''}`,
    MESSAGING_PLATFORM_SIGNALS
  );
  const isFreeEmail = recruiterDomain && FREE_EMAIL_DOMAINS.includes(recruiterDomain);
  const domainMismatch =
    recruiterDomain &&
    companyDomain &&
    !isFreeEmail &&
    !recruiterDomain.endsWith(companyDomain) &&
    !companyDomain.endsWith(recruiterDomain);

  let recruiterScore = 0;
  const recruiterEvidenceParts = [];
  if (isFreeEmail) {
    recruiterScore += 14;
    recruiterEvidenceParts.push(`Free webmail domain used: @${recruiterDomain}`);
  }
  if (domainMismatch) {
    recruiterScore += 10;
    recruiterEvidenceParts.push(
      `Recruiter domain (@${recruiterDomain}) differs from company website (${companyDomain})`
    );
  }
  if (messagingHits.length > 0) {
    recruiterScore += 8;
    recruiterEvidenceParts.push(`Off-platform messaging signal: ${messagingHits.join(', ')}`);
  }
  if (!input.recruiterEmail?.trim()) {
    recruiterScore += 6;
    recruiterEvidenceParts.push('No official recruiter email address provided');
  }
  recruiterScore = Math.min(22, recruiterScore);

  if (recruiterScore >= 14) {
    indicators.push({
      id: 'recruiter_authenticity',
      title: 'Recruiter Authenticity',
      status: 'Suspicious Channel',
      severity: SEVERITY_LEVELS.HIGH,
      scoreContribution: recruiterScore,
      explanation:
        'Recruiter contact relies on free webmail, informal messaging apps, or a mismatched domain.',
      evidence: recruiterEvidenceParts.join(' • '),
      recommendedAction:
        'Verify the recruiter’s profile on LinkedIn and contact the company’s official HR email listed on their corporate website.',
    });
    explanations.push(
      `The recruiter contact exhibits elevated risk (${recruiterEvidenceParts[0]}). Corporate recruiters typically communicate from official company domains.`
    );
  } else if (recruiterScore > 0) {
    indicators.push({
      id: 'recruiter_authenticity',
      title: 'Recruiter Authenticity',
      status: 'Needs Verification',
      severity: SEVERITY_LEVELS.MEDIUM,
      scoreContribution: recruiterScore,
      explanation: 'Partial recruiter metadata or off-platform outreach signal was detected.',
      evidence: recruiterEvidenceParts.join(' • '),
      recommendedAction:
        'Request an interview invite from an official corporate email address before sharing personal records.',
    });
    explanations.push(
      `Recruiter details require independent verification (${recruiterEvidenceParts.join('; ')}).`
    );
  } else {
    indicators.push({
      id: 'recruiter_authenticity',
      title: 'Recruiter Authenticity',
      status: 'Domain Consistent (Unverified)',
      severity: SEVERITY_LEVELS.NONE,
      scoreContribution: 0,
      explanation:
        'Recruiter email uses a custom domain consistent with the supplied website. Note: sender ownership is not live-verified.',
      evidence: `Recruiter email: ${input.recruiterEmail}`,
      recommendedAction:
        'Confirm the recruiter is genuinely employed at the company via LinkedIn or official directories.',
    });
  }

  // 3. Salary Anomaly (Max 18 pts)
  const numericSalary = parseNumericSalary(input.salaryAmount);
  const isInternship = input.jobType === 'Internship';
  const freq = (input.paymentFrequency || '').toLowerCase();
  const isLowExp = /0|fresher|none|no experience|student/i.test(input.experienceRequired || '');
  const isVeryShortHours = /1\s*-\s*2|1\s*hr|2\s*hrs|part.?time/i.test(input.workHours || '');
  let salaryScore = 0;
  let salaryEvidence = input.salaryAmount || 'No compensation specified';

  if (!input.salaryAmount?.trim()) {
    salaryScore += 4;
    salaryEvidence = 'Compensation field left blank.';
  } else if (numericSalary !== null) {
    if (isInternship && freq.includes('monthly') && numericSalary >= 80000) {
      salaryScore += 16;
      salaryEvidence = `High internship stipend claim (${input.salaryAmount} ${input.paymentFrequency}) relative to typical entry-level benchmarks.`;
    } else if (freq.includes('hourly') && numericSalary >= 120 && isLowExp) {
      salaryScore += 15;
      salaryEvidence = `Unusually high hourly rate (${input.salaryAmount}/hr) with minimal experience required.`;
    } else if (freq.includes('weekly') && numericSalary >= 25000) {
      salaryScore += 16;
      salaryEvidence = `High weekly payout promise (${input.salaryAmount}/week).`;
    } else if (isVeryShortHours && numericSalary >= 40000 && freq.includes('monthly')) {
      salaryScore += 14;
      salaryEvidence = `High pay (${input.salaryAmount}) paired with minimal work hours (${input.workHours}).`;
    }
  }
  salaryScore = Math.min(18, salaryScore);

  if (salaryScore >= 12) {
    indicators.push({
      id: 'salary_anomaly',
      title: 'Salary Anomaly',
      status: 'Anomaly Detected',
      severity: SEVERITY_LEVELS.HIGH,
      scoreContribution: salaryScore,
      explanation:
        'Promised compensation appears unusually high relative to role level, internship status, or stated work hours.',
      evidence: salaryEvidence,
      recommendedAction:
        'Compare the stated stipend or salary against trusted benchmarks (Glassdoor, Levels.fyi, or campus placement data).',
    });
    explanations.push(
      `Compensation anomaly flagged: ${salaryEvidence} Unrealistic pay-to-effort ratios are a frequent lure in recruitment scams.`
    );
  } else if (salaryScore > 0) {
    indicators.push({
      id: 'salary_anomaly',
      title: 'Salary Anomaly',
      status: 'Missing / Unclear',
      severity: SEVERITY_LEVELS.LOW,
      scoreContribution: salaryScore,
      explanation: 'Compensation details are vague or missing, making benchmarking difficult.',
      evidence: salaryEvidence,
      recommendedAction:
        'Ask for written compensation terms in an official offer letter before committing time or personal data.',
    });
  } else {
    indicators.push({
      id: 'salary_anomaly',
      title: 'Salary Anomaly',
      status: 'Within Normal Range',
      severity: SEVERITY_LEVELS.NONE,
      scoreContribution: 0,
      explanation: 'Stated compensation appears plausible for the role type and schedule.',
      evidence: `${input.salaryAmount} (${input.paymentFrequency})`,
      recommendedAction:
        'Verify whether stipend disbursements include hidden deductions or unpaid trial periods.',
    });
  }

  // 4. Personal Information Requests (Max 15 pts)
  const piiHits = findMatchingKeywords(combinedText, SENSITIVE_INFO_KEYWORDS);
  let piiScore = 0;
  if (piiHits.length > 0) {
    piiScore = Math.min(15, 10 + piiHits.length * 3);
    indicators.push({
      id: 'personal_info_requests',
      title: 'Personal Information Requests',
      status: 'Sensitive Data Requested',
      severity: SEVERITY_LEVELS.HIGH,
      scoreContribution: piiScore,
      explanation:
        'Posting asks for government IDs, banking details, or sensitive credentials prematurely.',
      evidence: `Matched terms: ${piiHits.slice(0, 4).map((t) => `"${t}"`).join(', ')}`,
      recommendedAction:
        'Do not share Aadhaar, PAN, SSN, passport scans, or bank details before verifying the employer and signing a legitimate offer.',
    });
    explanations.push(
      `Early request for sensitive personal or financial information (${piiHits.slice(0, 3).join(', ')}) detected. Never share ID numbers or bank details before verified onboarding.`
    );
  } else {
    indicators.push({
      id: 'personal_info_requests',
      title: 'Personal Information Requests',
      status: 'No Flag Triggered',
      severity: SEVERITY_LEVELS.NONE,
      scoreContribution: 0,
      explanation: 'No premature requests for Aadhaar, PAN, SSN, or banking credentials detected.',
      evidence: 'Application requirements do not mention sensitive identity or financial documents.',
      recommendedAction:
        'Share only standard career documents (resume, GitHub, portfolio) during initial screening.',
    });
  }

  // 5. Job Description Patterns (Max 10 pts)
  const patternHits = findMatchingKeywords(combinedText, URGENCY_AND_GUARANTEE_PATTERNS);
  const descLength = (input.jobDescription || '').trim().length;
  let patternScore = 0;
  const patternEvidence = [];

  if (patternHits.length > 0) {
    patternScore += Math.min(8, patternHits.length * 4);
    patternEvidence.push(`Urgency/guarantee phrases: ${patternHits.slice(0, 3).map((t) => `"${t}"`).join(', ')}`);
  }
  if (descLength < 100) {
    patternScore += 4;
    patternEvidence.push(`Very brief job description (${descLength} characters)`);
  }
  patternScore = Math.min(10, patternScore);

  if (patternScore >= 6) {
    indicators.push({
      id: 'job_description_patterns',
      title: 'Job Description Patterns',
      status: 'Suspicious Phrasing',
      severity: SEVERITY_LEVELS.MEDIUM,
      scoreContribution: patternScore,
      explanation:
        'Description contains high-pressure urgency, guaranteed selection claims, or lacks concrete role responsibilities.',
      evidence: patternEvidence.join(' • '),
      recommendedAction:
        'Treat "guaranteed selection", "no interview", and countdown deadlines as strong pressure-tactic warning signs.',
    });
    explanations.push(
      `Linguistic red flags found in the job text (${patternEvidence.join('; ')}). Reputable hiring processes rarely promise instant or guaranteed selection.`
    );
  } else if (patternScore > 0) {
    indicators.push({
      id: 'job_description_patterns',
      title: 'Job Description Patterns',
      status: 'Brief Description',
      severity: SEVERITY_LEVELS.LOW,
      scoreContribution: patternScore,
      explanation: 'The job description is quite short and lacks detailed day-to-day responsibilities.',
      evidence: patternEvidence.join(' • '),
      recommendedAction:
        'Request a clear role scope, interview rounds, and team structure before proceeding.',
    });
  } else {
    indicators.push({
      id: 'job_description_patterns',
      title: 'Job Description Patterns',
      status: 'Structured Description',
      severity: SEVERITY_LEVELS.NONE,
      scoreContribution: 0,
      explanation: 'Description contains adequate detail without common high-pressure scam clichés.',
      evidence: `Analyzed ${descLength} characters; 0 urgency/guarantee phrases matched.`,
      recommendedAction:
        'Check whether the same job posting appears verbatim on the company’s official careers page.',
    });
  }

  // 6. Company Verification Indicators (Max 10 pts)
  const appDomain = extractDomain(input.applicationUrl);
  const usesShortLink = appDomain && SHORT_LINK_DOMAINS.some((d) => appDomain.includes(d));
  const missingWebsite = !input.companyWebsite?.trim();
  const httpInsecure =
    (input.companyWebsite && input.companyWebsite.trim().startsWith('http://')) ||
    (input.applicationUrl && input.applicationUrl.trim().startsWith('http://'));

  let companyScore = 0;
  const companyEvidence = [];
  if (missingWebsite) {
    companyScore += 6;
    companyEvidence.push('No official company website URL supplied');
  }
  if (usesShortLink) {
    companyScore += 5;
    companyEvidence.push(`Shortened application link detected (${appDomain})`);
  }
  if (httpInsecure) {
    companyScore += 3;
    companyEvidence.push('Unencrypted http:// URL provided');
  }
  companyScore = Math.min(10, companyScore);

  if (companyScore >= 5) {
    indicators.push({
      id: 'company_verification',
      title: 'Company Verification Indicators',
      status: 'Unverified / Missing Info',
      severity: SEVERITY_LEVELS.MEDIUM,
      scoreContribution: companyScore,
      explanation:
        'Company web presence could not be cross-checked due to missing URL or obscured shortened links.',
      evidence: companyEvidence.join(' • '),
      recommendedAction:
        'Look up the company in official corporate registries (MCA/SEC), LinkedIn company pages, and domain age tools.',
    });
    explanations.push(
      `Company web presence is incomplete (${companyEvidence.join('; ')}). Note that missing verification data alone is not proof of fraud, so check official registries independently.`
    );
  } else {
    indicators.push({
      id: 'company_verification',
      title: 'Company Verification Indicators',
      status: 'Unverified (URL Provided)',
      severity: SEVERITY_LEVELS.NONE,
      scoreContribution: 0,
      explanation:
        'A website URL was supplied, though this demo simulation does not perform live external business registry verification.',
      evidence: `Submitted website: ${input.companyWebsite}`,
      recommendedAction:
        'Open the company website independently in a browser and confirm the listed role exists on its official Careers section.',
    });
  }

  const totalScore = Math.min(
    100,
    Math.max(
      4,
      indicators.reduce((acc, item) => acc + item.scoreContribution, 0)
    )
  );

  if (explanations.length === 0) {
    explanations.push(
      'No major heuristic fraud signals were triggered across payment, email domain, compensation, or sensitive data rules. Remember that this automated check cannot guarantee an employer is legitimate.'
    );
  }

  const riskMeta = getRiskMeta(totalScore);

  const riskBreakdown = [
    { category: 'Payment Demands', score: paymentScore, max: 28 },
    { category: 'Recruiter Info', score: recruiterScore, max: 22 },
    { category: 'Compensation', score: salaryScore, max: 18 },
    { category: 'Personal Info', score: piiScore, max: 15 },
    { category: 'Job Description', score: patternScore, max: 10 },
    { category: 'Company Info', score: companyScore, max: 10 },
  ];

  const recommendedActions = [
    'Verify the company through official corporate registries, LinkedIn, and its primary website.',
    'Check that the recruiter’s email domain exactly matches the official company domain.',
    'Never pay registration, training, equipment, or verification fees.',
    'Avoid sharing sensitive personal information (Aadhaar, PAN, SSN, bank details) prior to verified onboarding.',
    'Contact the employer directly through its official website or careers portal to confirm the listing.',
  ];

  return {
    riskScore: totalScore,
    riskLevel: riskMeta.level,
    indicators,
    explainableReasons: explanations,
    riskBreakdown,
    recommendedActions,
    isDemoSimulation: true,
  };
}
