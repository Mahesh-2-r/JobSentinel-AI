/**
 * Backend API Endpoints (FastAPI /api/v1)
 */

export const API_ENDPOINTS = {
  ANALYZE: '/analyze',
  ANALYZE_TEXT: '/analyze/text',
  GET_ANALYSIS_BY_ID: (id) => `/analyze/${encodeURIComponent(id)}`,
  DASHBOARD_STATS: '/dashboard/stats',
  DASHBOARD_HISTORY: '/dashboard/history',
  REPORTS: '/reports',
};
