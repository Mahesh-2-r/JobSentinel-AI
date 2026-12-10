/**
 * Backend-Ready API Configuration
 * ------------------------------------------------------------
 * Prepared for future integration with a Python FastAPI backend,
 * NLP/ML fraud classification pipeline, and MongoDB persistence.
 *
 * Currently running in simulated demo mode (`USE_MOCK_ANALYSIS = true`).
 */

export const API_CONFIG = {
  BASE_URL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1',
  TIMEOUT_MS: 15000,
  USE_MOCK_ANALYSIS: true,
  ENGINE_VERSION: 'demo-rules-v1.0',
  ENDPOINTS: {
    ANALYZE_OPPORTUNITY: '/analyses/evaluate',
    GET_ANALYSES: '/analyses',
    GET_ANALYSIS_BY_ID: (id) => `/analyses/${id}`,
    DELETE_ANALYSIS: (id) => `/analyses/${id}`,
    AUTH_LOGIN: '/auth/login',
    AUTH_REGISTER: '/auth/register',
    USER_PROFILE: '/users/me',
  },
};
