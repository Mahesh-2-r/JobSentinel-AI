import { ENV } from '@/app/config/env';

/**
 * Lightweight REST API client for the FastAPI backend.
 */
export async function apiRequest(endpoint, options = {}) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), ENV.API_TIMEOUT_MS);

  try {
    const response = await fetch(`${ENV.API_BASE_URL}${endpoint}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
      signal: controller.signal,
    });

    if (!response.ok) {
      let detail = `API error (${response.status})`;
      try {
        const body = await response.json();
        if (body?.detail) detail = body.detail;
      } catch {
        // Fallback to HTTP status message
      }
      throw new Error(detail);
    }
    return response.json();
  } finally {
    clearTimeout(timeout);
  }
}
