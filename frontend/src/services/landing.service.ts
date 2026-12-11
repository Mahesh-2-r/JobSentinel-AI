import {
  HERO_PREVIEW_SAMPLES,
  HOW_IT_WORKS_STEPS,
  LANDING_FEATURES,
  SAFETY_RED_FLAGS,
  TRUST_PILLARS,
  type PreviewSample,
} from '@/mocks/landing.mock';

export type { PreviewSample };

export function getLandingContent() {
  return {
    heroPreviews: HERO_PREVIEW_SAMPLES,
    trustPillars: TRUST_PILLARS,
    features: LANDING_FEATURES,
    howItWorksSteps: HOW_IT_WORKS_STEPS,
    safetyRedFlags: SAFETY_RED_FLAGS,
  };
}
