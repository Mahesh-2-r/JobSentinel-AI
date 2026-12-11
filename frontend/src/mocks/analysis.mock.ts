import type {
  AnalysisIndicator,
  AnalysisResult,
  HighlightedPhrase,
  RiskLevel,
} from '@/types/analysis.types';
import type { JobScanInput } from '@/types/job.types';

interface PhraseRule {
  id: string;
  category: string;
  title: string;
  severity: RiskLevel;
  points: number;
  pattern: RegExp;
  reason: string;
}

const PHRASE_RULES: PhraseRule[] = [
  {
    id: 'fee-demand',
    category: 'Upfront Fee Demand',
    title: 'Registration or Deposit Mentioned',
    severity: 'High',
    points: 35,
    pattern:
      /\b(registration fee|security deposit|refundable (?:fee|deposit)|training (?:fee|charge)|processing fee|equipment fee|via upi|upi payment|gift card|wire transfer)\b/gi,
    reason:
      'Legitimate employers never ask applicants to pay upfront registration, training, or refundable deposit fees.',
  },
  {
    id: 'no-interview',
    category: 'Bypassed Hiring Process',
    title: 'Instant Joining / No Interview Promise',
    severity: 'High',
    points: 18,
    pattern:
      /\b(no interview required|no interview|direct joining|instant joining|guaranteed job|100% job guarantee)\b/gi,
    reason:
      'Guaranteed offers without any technical or HR screening are a common hallmark of recruitment scams.',
  },
  {
    id: 'pii-request',
    category: 'Sensitive PII Request',
    title: 'Early Sensitive Identity or Bank Request',
    severity: 'High',
    points: 24,
    pattern:
      /\b(aadhaar|pan card|passport copy|ssn|bank details|bank account|otp|cvv|cancelled cheque)\b/gi,
    reason:
      'Requesting government ID numbers, banking details, or OTPs prior to verified onboarding exposes you to identity theft.',
  },
  {
    id: 'off-platform-chat',
    category: 'Unverified Channel',
    title: 'Off-Platform Messaging Redirection',
    severity: 'Medium',
    points: 14,
    pattern: /\b(on telegram|via telegram|on whatsapp|via whatsapp|whatsapp call|telegram)\b/gi,
    reason:
      'Conducting interviews or document collection solely on Telegram or WhatsApp bypasses official corporate oversight.',
  },
  {
    id: 'urgency-bait',
    category: 'High-Pressure Language',
    title: 'Urgency or Unrealistic Effort Claims',
    severity: 'Medium',
    points: 12,
    pattern:
      /\b(urgent hiring|immediate joining|limited slots|working just \d+ hours|easy typing job|make money fast)\b/gi,
    reason:
      'Artificial urgency and minimal-effort high-income claims are used to rush applicants past careful verification.',
  },
];

const FREE_EMAIL_DOMAINS = new Set([
  'gmail.com',
  'googlemail.com',
  'yahoo.com',
  'yahoo.co.in',
  'ymail.com',
  'outlook.com',
  'hotmail.com',
  'live.com',
  'icloud.com',
  'proton.me',
  'protonmail.com',
  'mail.com',
]);

const URL_SHORTENERS = new Set(['bit.ly', 'tinyurl.com', 't.co', 'rb.gy', 'cutt.ly', 'goo.gl']);

function extractDomain(raw?: string): string | null {
  if (!raw?.trim()) return null;
  const trimmed = raw.trim().toLowerCase();
  if (trimmed.includes('@')) {
    return trimmed.split('@')[1] || null;
  }
  try {
    const url = new URL(/^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`);
    return url.hostname.replace(/^www\./, '');
  } catch {
    return null;
  }
}

function findHighlightedPhrases(description: string): {
  phrases: HighlightedPhrase[];
  ruleScores: number;
  triggeredTitles: Set<string>;
} {
  const phrases: HighlightedPhrase[] = [];
  const seenSpans = new Set<string>();
  const triggeredRules = new Set<string>();
  const triggeredTitles = new Set<string>();
  let ruleScores = 0;

  for (const rule of PHRASE_RULES) {
    const regex = new RegExp(rule.pattern.source, rule.pattern.flags);
    let match: RegExpExecArray | null;
    while ((match = regex.exec(description)) !== null) {
      const matchedText = match[0];
      const spanKey = `${match.index}:${matchedText.toLowerCase()}`;
      if (!seenSpans.has(spanKey)) {
        seenSpans.add(spanKey);
        phrases.push({
          id: `${rule.id}-${match.index}`,
          phrase: matchedText,
          reason: rule.reason,
          severity: rule.severity,
          category: rule.category,
        });
      }
      if (!triggeredRules.has(rule.id)) {
        triggeredRules.add(rule.id);
        triggeredTitles.add(rule.title);
        ruleScores += rule.points;
      }
    }
  }

  return { phrases, ruleScores, triggeredTitles };
}

export function runSimulatedAnalysis(input: JobScanInput): AnalysisResult {
  const description = input.jobDescription.trim();
  const { phrases, ruleScores } = findHighlightedPhrases(description);

  let score = ruleScores;
  const indicators: AnalysisIndicator[] = [];
  const warningSigns: string[] = [];

  if (input.askedForFee === 'yes') {
    score += 36;
    warningSigns.push('Applicant confirmed an upfront fee or deposit was requested.');
    indicators.push({
      id: 'asked-for-fee',
      title: 'Upfront Fee Requested',
      severity: 'High',
      summary: 'You reported that this opportunity requested an upfront fee or payment.',
      evidence: 'Were you asked to pay a fee? → Yes',
    });
  } else if (input.askedForFee === 'unsure') {
    score += 12;
    warningSigns.push('Potential payment or deposit requirement marked as uncertain.');
    indicators.push({
      id: 'fee-uncertain',
      title: 'Unclear Payment Terms',
      severity: 'Medium',
      summary: 'Confirm in writing that zero training, kit, or deposit charges apply.',
      evidence: 'Were you asked to pay a fee? → Unsure',
    });
  }

  const emailDomain = extractDomain(input.recruiterEmail);
  const websiteDomain = extractDomain(input.companyWebsite);
  const jobUrlDomain = extractDomain(input.jobUrl);

  if (emailDomain && FREE_EMAIL_DOMAINS.has(emailDomain)) {
    score += 16;
    warningSigns.push(`Recruiter uses personal webmail (@${emailDomain}) instead of a corporate domain.`);
    indicators.push({
      id: 'recruiter-email',
      title: 'Free Webmail Recruiter Email',
      severity: 'Medium',
      summary: 'Established employers normally contact candidates from their official domain.',
      evidence: input.recruiterEmail || `@${emailDomain}`,
    });
  } else if (
    emailDomain &&
    websiteDomain &&
    !emailDomain.endsWith(websiteDomain) &&
    !websiteDomain.endsWith(emailDomain)
  ) {
    score += 14;
    warningSigns.push(
      `Recruiter email domain (@${emailDomain}) does not match company website (${websiteDomain}).`
    );
    indicators.push({
      id: 'domain-mismatch',
      title: 'Recruiter & Website Domain Mismatch',
      severity: 'Medium',
      summary: 'Verify whether the recruiter is an authorized agency or impersonating the employer.',
      evidence: `@${emailDomain} vs ${websiteDomain}`,
    });
  } else if (emailDomain) {
    indicators.push({
      id: 'recruiter-email-ok',
      title: 'Recruiter Domain Provided',
      severity: 'Low',
      summary: 'Custom domain detected; confirm sender authenticity via the official website.',
      evidence: input.recruiterEmail || `@${emailDomain}`,
    });
  }

  if (!input.companyWebsite?.trim()) {
    score += 8;
    warningSigns.push('No official company website was supplied for cross-verification.');
    indicators.push({
      id: 'missing-website',
      title: 'Company Website Missing',
      severity: 'Medium',
      summary: 'Look up the official employer portal independently before submitting documents.',
      evidence: 'Company website field left blank',
    });
  }

  if (jobUrlDomain && URL_SHORTENERS.has(jobUrlDomain)) {
    score += 15;
    warningSigns.push(`Shortened application link (${jobUrlDomain}) conceals the destination site.`);
    indicators.push({
      id: 'short-url',
      title: 'Shortened Application URL',
      severity: 'Medium',
      summary: 'URL shorteners mask the final domain hosting the application form.',
      evidence: input.jobUrl || jobUrlDomain,
    });
  }

  if (input.salaryOffered?.trim()) {
    const salaryText = input.salaryOffered.toLowerCase();
    if (
      /(\d+\s*hr|hrs\/day|per day|\/week|weekly)/.test(salaryText) ||
      /(85,000|90,000|1,00,000|\$\s?[3-9]\d{3})/.test(salaryText)
    ) {
      score += 14;
      warningSigns.push('Stated compensation appears unusually high for the effort or role tier.');
      indicators.push({
        id: 'salary-anomaly',
        title: 'Compensation Anomaly',
        severity: 'Medium',
        summary: 'Compare offered pay and work hours against standard market stipends.',
        evidence: input.salaryOffered,
      });
    }
  }

  for (const phrase of phrases) {
    if (!warningSigns.some((w) => w.toLowerCase().includes(phrase.category.toLowerCase()))) {
      warningSigns.push(`${phrase.category}: "${phrase.phrase}" — ${phrase.reason}`);
    }
  }

  if (indicators.length === 0) {
    indicators.push({
      id: 'clean-scan',
      title: 'Standard Posting Structure',
      severity: 'Low',
      summary: 'No fee demands, off-platform redirects, or suspicious phrase patterns matched.',
      evidence: `${description.length} characters scanned`,
    });
  }

  const boundedScore = Math.max(8, Math.min(98, score));
  const riskLevel: RiskLevel =
    boundedScore >= 60 ? 'High' : boundedScore >= 30 ? 'Medium' : 'Low';

  const demoConfidence =
    riskLevel === 'High'
      ? Math.min(94, 72 + phrases.length * 4)
      : riskLevel === 'Medium'
      ? 68
      : 76;

  const explanation =
    riskLevel === 'High'
      ? `Simulated analysis flagged this posting as High Risk (${boundedScore}/100) due to strong fraud patterns including ${warningSigns[0] || 'suspicious solicitation markers'}.`
      : riskLevel === 'Medium'
      ? `Simulated analysis categorized this posting as Medium Risk (${boundedScore}/100). Several verification details—such as contact domains or unverified links—warrant caution before applying.`
      : `Simulated analysis categorized this posting as Low Risk (${boundedScore}/100). No major fraud indicators were triggered, though independent company verification is always advised.`;

  const recommendations =
    riskLevel === 'High'
      ? [
          'Do not pay any registration fee, training deposit, or onboarding transfer via UPI or wire.',
          'Avoid sending Aadhaar, PAN, passport scans, or bank details over Telegram or WhatsApp.',
          'Report this posting via Report a Scam to help warn other students and applicants.',
        ]
      : riskLevel === 'Medium'
      ? [
          'Locate the official company website independently and verify the job opening on its Careers page.',
          'Request official communication from a verified corporate email domain before sharing personal records.',
          'Never pay any fee or deposit if requested later in the hiring process.',
        ]
      : [
          'Confirm the listing directly on the employer’s official website before sharing sensitive documents.',
          'Keep copies of official offer letters and verify interview calendar invites come from corporate domains.',
        ];

  return {
    id: `demo-${Date.now().toString(36)}`,
    analyzedAt: new Date().toISOString(),
    input: { ...input },
    riskLevel,
    riskScore: boundedScore,
    demoConfidence,
    explanation,
    warningSigns:
      warningSigns.length > 0
        ? warningSigns
        : ['No major suspicious warning signs triggered in simulated check.'],
    highlightedPhrases: phrases,
    indicators,
    recommendations,
    isSimulatedDemo: true,
  };
}
