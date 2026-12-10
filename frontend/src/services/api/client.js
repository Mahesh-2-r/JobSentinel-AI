import { ENV } from '@/app/config/env';

export class ApiError extends Error {
  constructor(message, { status = 0, code = 'api_error', isNetworkError = false, errors = [] } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.isNetworkError = isNetworkError;
    this.errors = errors;
  }
}

/**
 * Lightweight REST API client for the FastAPI backend.
 */
export async function apiRequest(endpoint, options = {}) {
  const controller = new AbortController();
  const timeoutMs = options.timeoutMs ?? ENV.API_TIMEOUT_MS;
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  const url = endpoint.startsWith('http')
    ? endpoint
    : `${ENV.API_BASE_URL}${endpoint}`;

  try {
    const response = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
      signal: controller.signal,
    });

    if (!response.ok) {
      let message = `API error (${response.status})`;
      let code = 'http_error';
      let errors = [];

      try {
        const body = await response.json();
        if (body?.error) code = body.error;
        if (Array.isArray(body?.errors) && body.errors.length > 0) {
          errors = body.errors;
          const first = body.errors[0];
          const field = first?.field ? `${first.field.replace(/^body\./, '')}: ` : '';
          message = `${field}${first?.message || body.detail || message}`;
        } else if (body?.detail) {
          message = typeof body.detail === 'string' ? body.detail : message;
        }
      } catch {
        // Fallback to HTTP status message
      }

      throw new ApiError(message, {
        status: response.status,
        code,
        isNetworkError: false,
        errors,
      });
    }

    return response.json();
  } catch (err) {
    if (err instanceof ApiError) throw err;
    const isTimeout = err?.name === 'AbortError';
    throw new ApiError(
      isTimeout ? 'Backend request timed out.' : 'Unable to reach backend API.',
      {
        status: 0,
        code: isTimeout ? 'timeout' : 'network_error',
        isNetworkError: true,
      }
    );
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Probe FastAPI /health endpoint with a fast timeout.
 */
export async function checkBackendHealth() {
  try {
    const data = await apiRequest(ENV.HEALTH_URL, {
      method: 'GET',
      timeoutMs: ENV.HEALTH_TIMEOUT_MS,
    });
    return {
      connected: data?.status === 'healthy',
      modelStatus: data?.ml_model?.model_status || 'unknown',
      modelName: data?.ml_model?.model_name || 'heuristic-demo-fallback',
      isDemoFallback: Boolean(data?.ml_model?.is_demo_fallback ?? true),
      storageMode: data?.database?.mode || 'in_memory',
    };
  } catch {
    return {
      connected: false,
      modelStatus: 'offline',
      modelName: 'local-demo-engine',
      isDemoFallback: true,
      storageMode: 'localStorage',
    };
  }
}
