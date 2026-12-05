import { ENV } from '@/constants/env';

/**
 * Typed HTTP client for Laventra Node.js + Express + MongoDB backend.
 * Reads base URL from EXPO_PUBLIC_API_BASE_URL via ENV.API_BASE_URL.
 */
export class ApiClient {
  constructor(baseUrl = ENV.API_BASE_URL) {
    this.baseUrl = baseUrl.replace(/\/+$/, '');
    this.accessToken = null;
    this.refreshToken = null;
  }

  setTokens(accessToken, refreshToken = null) {
    this.accessToken = accessToken || null;
    if (refreshToken !== undefined) {
      this.refreshToken = refreshToken || null;
    }
  }

  setAccessToken(token) {
    this.accessToken = token || null;
  }

  async request(path, options = {}, allowRefresh = true) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), ENV.API_TIMEOUT_MS);

    try {
      const isFormData =
        typeof FormData !== 'undefined' && options.body instanceof FormData;

      const response = await fetch(`${this.baseUrl}${path}`, {
        ...options,
        signal: controller.signal,
        headers: {
          ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
          ...(this.accessToken
            ? { Authorization: `Bearer ${this.accessToken}` }
            : {}),
          ...(options.headers ?? {}),
        },
      });

      if (response.status === 401 && allowRefresh && this.refreshToken) {
        const refreshed = await this.tryRefresh();
        if (refreshed) {
          clearTimeout(timeout);
          return this.request(path, options, false);
        }
      }

      const payload = await response.json();
      if (!response.ok) {
        return {
          success: false,
          data: payload.data ?? null,
          error: payload.error ?? {
            code: `HTTP_${response.status}`,
            message: response.statusText || 'Request failed',
          },
          timestamp: new Date().toISOString(),
        };
      }
      return payload;
    } catch (err) {
      return {
        success: false,
        data: null,
        error: {
          code: 'NETWORK_ERROR',
          message:
            err instanceof Error
              ? err.message
              : 'Unable to reach Laventra server. Check EXPO_PUBLIC_API_BASE_URL.',
        },
        timestamp: new Date().toISOString(),
      };
    } finally {
      clearTimeout(timeout);
    }
  }

  async tryRefresh() {
    try {
      const res = await fetch(`${this.baseUrl}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken: this.refreshToken }),
      });
      if (!res.ok) return false;
      const body = await res.json();
      if (body?.success && body.data?.accessToken) {
        this.accessToken = body.data.accessToken;
        if (body.data.refreshToken) {
          this.refreshToken = body.data.refreshToken;
        }
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }
}

export const apiClient = new ApiClient();
