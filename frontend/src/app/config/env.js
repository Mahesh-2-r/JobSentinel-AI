/**
 * Validated Frontend Environment Configuration
 * Aligns with FastAPI backend defaults (`http://127.0.0.1:8000/api/v1`).
 */

const rawMockFlag = import.meta.env.VITE_USE_MOCK_ANALYSIS;
const rawBackendAuthFlag = import.meta.env.VITE_USE_BACKEND_AUTH;

export const ENV = {
  API_BASE_URL: (import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api/v1').replace(/\/+$/, ''),
  USE_MOCK_ANALYSIS: rawMockFlag === undefined ? true : rawMockFlag !== 'false',
  USE_BACKEND_AUTH: rawBackendAuthFlag === 'true',
  API_TIMEOUT_MS: 15000,
  ENGINE_VERSION: 'demo-rules-v1.0',
};
