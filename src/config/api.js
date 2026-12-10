/**
 * Backend-Ready API Configuration
 * ------------------------------------------------------------
 * Prepared for integration with a Python FastAPI backend,
 * NLP/ML fraud classification pipeline, role-based JWT auth, and MongoDB persistence.
 */

export const API_CONFIG = {
  BASE_URL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1',
  TIMEOUT_MS: 15000,
  USE_MOCK_ANALYSIS: import.meta.env.VITE_USE_LIVE_API === 'true' ? false : true,
  ENGINE_VERSION: 'demo-rules-v1.0',
  ENDPOINTS: {
    ANALYZE_OPPORTUNITY: '/analyses/evaluate',
    GET_ANALYSES: '/analyses',
    GET_ANALYSIS_BY_ID: (id) => `/analyses/${id}`,
    DELETE_ANALYSIS: (id) => `/analyses/${id}`,
    SAVED_JOBS: '/saved',
    SCAM_REPORTS: '/reports',
    DELETE_REPORT: (id) => `/reports/${id}`,
    AUTH_LOGIN: '/auth/login',
    AUTH_REGISTER: '/auth/register',
    AUTH_ME: '/auth/me',
    USER_PROFILE: '/users/me',
    CHANGE_PASSWORD: '/users/me/password',
    RECRUITER_LISTINGS: '/recruiter/listings',
    RECRUITER_LISTING_BY_ID: (id) => `/recruiter/listings/${id}`,
    ADMIN_METRICS: '/admin/metrics',
    ADMIN_USERS: '/admin/users',
    ADMIN_USER_STATUS: (id) => `/admin/users/${id}/status`,
    ADMIN_REPORTS: '/admin/reports',
    ADMIN_REPORT_STATUS: (id) => `/admin/reports/${id}/status`,
    ADMIN_LISTINGS: '/admin/listings',
    ADMIN_LISTING_STATUS: (id) => `/admin/listings/${id}/status`,
  },
};
