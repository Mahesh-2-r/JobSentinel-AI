/**
 * Validated Frontend Environment Configuration
 * Defaults to Vite proxy '/api/v1' in dev so CORS works across localhost and 127.0.0.1,
 * with automatic offline fallback if the FastAPI backend is not running.
 */

const rawMockFlag = import.meta.env.VITE_USE_MOCK_ANALYSIS;
const rawBackendAuthFlag = import.meta.env.VITE_USE_BACKEND_AUTH;
const rawBaseUrl = import.meta.env.VITE_API_BASE_URL;

export const ENV = {
  API_BASE_URL: (rawBaseUrl || '/api/v1').replace(/\/+$/, ''),
  HEALTH_URL: rawBaseUrl
    ? `${rawBaseUrl.replace(/\/+$/, '').replace(/\/api\/v1$/, '')}/health`
    : '/health',
  USE_MOCK_ANALYSIS: rawMockFlag === 'true',
  USE_BACKEND_AUTH: rawBackendAuthFlag === 'true',
  API_TIMEOUT_MS: 12000,
  HEALTH_TIMEOUT_MS: 2500,
  ENGINE_VERSION: 'hybrid-v1.0',
};
