import axios, { create as createAxios } from 'axios';
import { ENV } from '@/constants/env';
import { getSecureItem, setSecureItem, STORAGE_KEYS } from '@/utils/storage';

/**
 * Axios-powered API client for the Laventra Node.js + Express + MongoDB backend.
 * Base URL is loaded from EXPO_PUBLIC_API_BASE_URL in mobile/.env.
 */
class ApiClient {
  constructor(baseUrl = ENV.API_BASE_URL) {
    this.baseUrl = baseUrl.replace(/\/+$/, '');
    this.accessToken = null;
    this.refreshToken = null;
    this.refreshPromise = null;

    this.http = createAxios({
      baseURL: this.baseUrl,
      timeout: ENV.API_TIMEOUT_MS,
      headers: {
        Accept: 'application/json',
      },
    });

    this.http.interceptors.request.use((config) => {
      if (this.accessToken) {
        config.headers = config.headers || {};
        config.headers.Authorization = `Bearer ${this.accessToken}`;
      }
      return config;
    });

    this.http.interceptors.response.use(
      (response) => response,
      async (error) => {
        const original = error?.config;
        if (
          error?.response?.status === 401 &&
          original &&
          !original._retry &&
          this.refreshToken &&
          !String(original.url || '').includes('/auth/refresh')
        ) {
          original._retry = true;
          const ok = await this.tryRefresh();
          if (ok) {
            original.headers = original.headers || {};
            original.headers.Authorization = `Bearer ${this.accessToken}`;
            return this.http(original);
          }
        }
        return Promise.reject(error);
      },
    );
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

  async tryRefresh() {
    if (this.refreshPromise) {
      return this.refreshPromise;
    }

    this.refreshPromise = (async () => {
      try {
        const res = await axios.post(
          `${this.baseUrl}/auth/refresh`,
          { refreshToken: this.refreshToken },
          { timeout: ENV.API_TIMEOUT_MS },
        );
        const payload = res.data;
        if (payload?.success && payload.data?.accessToken) {
          this.accessToken = payload.data.accessToken;
          if (payload.data.refreshToken) {
            this.refreshToken = payload.data.refreshToken;
          }
          const raw = await getSecureItem(STORAGE_KEYS.AUTH_SESSION);
          if (raw) {
            const parsed = JSON.parse(raw);
            await setSecureItem(
              STORAGE_KEYS.AUTH_SESSION,
              JSON.stringify({
                ...parsed,
                accessToken: this.accessToken,
                refreshToken: this.refreshToken,
              }),
            );
          }
          return true;
        }
        return false;
      } catch {
        return false;
      } finally {
        this.refreshPromise = null;
      }
    })();

    return this.refreshPromise;
  }

  async request(path, options = {}) {
    try {
      const method = (options.method || 'GET').toUpperCase();
      const isFormData =
        typeof FormData !== 'undefined' && options.body instanceof FormData;

      let data = options.data;
      if (data === undefined && options.body !== undefined) {
        if (isFormData) {
          data = options.body;
        } else if (typeof options.body === 'string') {
          try {
            data = JSON.parse(options.body);
          } catch {
            data = options.body;
          }
        } else {
          data = options.body;
        }
      }

      const response = await this.http.request({
        url: path,
        method,
        data,
        params: options.params,
        headers: {
          ...(isFormData
            ? { 'Content-Type': 'multipart/form-data' }
            : { 'Content-Type': 'application/json' }),
          ...(options.headers ?? {}),
        },
      });

      return response.data;
    } catch (err) {
      const serverBody = err?.response?.data;
      if (serverBody && typeof serverBody === 'object' && 'success' in serverBody) {
        return serverBody;
      }

      const status = err?.response?.status;
      return {
        success: false,
        data: null,
        error: {
          code: status ? `HTTP_${status}` : 'NETWORK_ERROR',
          message:
            err?.message ||
            'Unable to reach Laventra server. Check EXPO_PUBLIC_API_BASE_URL.',
        },
        timestamp: new Date().toISOString(),
      };
    }
  }
}

export const apiClient = new ApiClient();
