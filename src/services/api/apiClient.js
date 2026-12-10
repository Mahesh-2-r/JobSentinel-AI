import { API_CONFIG } from '../../config/api';

/**
 * Lightweight REST API client prepared for future Python FastAPI + MongoDB backend.
 */
export async function apiRequest(endpoint, options = {}) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), API_CONFIG.TIMEOUT_MS);

  try {
    const response = await fetch(`${API_CONFIG.BASE_URL}${endpoint}`, {
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
      signal: controller.signal,
      ...options,
    });

    if (!response.ok) {
      throw new Error(`API error (${response.status})`);
    }
    return response.json();
  } finally {
    clearTimeout(timeout);
  }
}
