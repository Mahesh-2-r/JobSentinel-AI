import type { JobScanInput } from './job.types';

export type RiskLevel = 'Low' | 'Medium' | 'High';

export interface HighlightedPhrase {
  id: string;
  phrase: string;
  reason: string;
  severity: RiskLevel;
  category: string;
}

export interface AnalysisIndicator {
  id: string;
  title: string;
  severity: RiskLevel;
  summary: string;
  evidence: string;
}

export interface AnalysisResult {
  id: string;
  analyzedAt: string;
  input: JobScanInput;
  riskLevel: RiskLevel;
  riskScore: number;
  demoConfidence: number;
  explanation: string;
  warningSigns: string[];
  highlightedPhrases: HighlightedPhrase[];
  indicators: AnalysisIndicator[];
  recommendations: string[];
  isSimulatedDemo: boolean;
}
