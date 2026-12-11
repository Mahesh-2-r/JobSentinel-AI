import {
  ABOUT_PILLARS,
  CONTACT_CONFIG,
  HOW_IT_WORKS_STEPS,
  LANDING_FEATURES,
  SAFETY_RED_FLAGS,
  VERIFICATION_CHECKLIST,
  type AboutPillarItem,
  type HowItWorksStepItem,
  type LandingFeatureItem,
  type SafetyGuideItem,
  type VerificationChecklistItem,
} from '@/mocks/landing.mock';

export type {
  AboutPillarItem,
  HowItWorksStepItem,
  LandingFeatureItem,
  SafetyGuideItem,
  VerificationChecklistItem,
};

export function getLandingContent() {
  return {
    howItWorksSteps: HOW_IT_WORKS_STEPS,
    features: LANDING_FEATURES,
    safetyRedFlags: SAFETY_RED_FLAGS,
    verificationChecklist: VERIFICATION_CHECKLIST,
    aboutPillars: ABOUT_PILLARS,
    contact: CONTACT_CONFIG,
  };
}
