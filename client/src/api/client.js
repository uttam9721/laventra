import axios from 'axios';

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1';
export const SOCKET_URL =
  import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

const TOKEN_KEY = 'laventra_access_token';
const REFRESH_KEY = 'laventra_refresh_token';
const REQUEST_TIMEOUT_MS = 60000;

export function getAccessToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function getRefreshToken() {
  return localStorage.getItem(REFRESH_KEY);
}

export function setTokens(accessToken, refreshToken) {
  if (accessToken) localStorage.setItem(TOKEN_KEY, accessToken);
  if (refreshToken) localStorage.setItem(REFRESH_KEY, refreshToken);
}

export function clearTokens() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(REFRESH_KEY);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('laventra:auth-cleared'));
  }
}

const axiosClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: REQUEST_TIMEOUT_MS,
});

let refreshPromise = null;

async function refreshAccessToken() {
  if (refreshPromise) return refreshPromise;

  const refreshToken = getRefreshToken();
  if (!refreshToken) return null;

  refreshPromise = (async () => {
    try {
      const res = await axios.post(
        `${API_BASE_URL}/auth/refresh`,
        { refreshToken },
        {
          timeout: REQUEST_TIMEOUT_MS,
          headers: { 'Content-Type': 'application/json' },
        },
      );
      const data = res?.data;
      const nextAccess =
        data?.accessToken ||
        data?.data?.accessToken ||
        data?.tokens?.accessToken ||
        data?.data?.tokens?.accessToken;
      const nextRefresh =
        data?.refreshToken ||
        data?.data?.refreshToken ||
        data?.tokens?.refreshToken ||
        data?.data?.tokens?.refreshToken;
      if (nextAccess) {
        setTokens(nextAccess, nextRefresh || refreshToken);
      }
      return nextAccess || null;
    } catch (err) {
      const status = err?.response?.status;
      if (status === 401 || status === 403) {
        clearTokens();
      }
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

axiosClient.interceptors.request.use((config) => {
  if (config._auth !== false) {
    const token = getAccessToken();
    if (token) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  if (config.data instanceof FormData && config.headers) {
    delete config.headers['Content-Type'];
  }
  return config;
});

axiosClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error?.config;
    const status = error?.response?.status;

    if (
      status === 401 &&
      originalRequest &&
      originalRequest._auth !== false &&
      !originalRequest._retry
    ) {
      originalRequest._retry = true;
      const newToken = await refreshAccessToken();
      if (newToken) {
        originalRequest.headers = originalRequest.headers || {};
        originalRequest.headers.Authorization = `Bearer ${newToken}`;
        return axiosClient(originalRequest);
      }
    }

    return Promise.reject(error);
  },
);

function normalizeAxiosError(error) {
  if (axios.isCancel(error) || error?.code === 'ERR_CANCELED') {
    const cancelErr = new Error('Request canceled');
    cancelErr.name = 'AbortError';
    cancelErr.code = 'ABORTED';
    return cancelErr;
  }

  const status = error?.response?.status;
  const data = error?.response?.data ?? null;
  const errMsg =
    (typeof data?.message === 'string' && data.message) ||
    (typeof data?.error?.message === 'string' && data.error.message) ||
    (typeof data?.error === 'string' && data.error) ||
    (error?.code === 'ECONNABORTED'
      ? 'Request timed out. Please try again.'
      : error?.message || `Request failed (${status || 'network'})`);

  const err = new Error(errMsg);
  err.status = status;
  err.data = data;
  err.code = data?.error?.code || error?.code;
  err.details = data?.error?.details;
  return err;
}

export async function apiRequest(path, options = {}) {
  const { auth = true, method = 'GET', body, headers = {}, params, signal, ...rest } = options;

  const isFormData = body instanceof FormData;
  const reqHeaders = { ...headers };
  if (!isFormData && !reqHeaders['Content-Type']) {
    reqHeaders['Content-Type'] = 'application/json';
  }

  try {
    const response = await axiosClient.request({
      url: path,
      method,
      data: body,
      params,
      headers: reqHeaders,
      signal,
      _auth: auth,
      ...rest,
    });
    return response.data;
  } catch (error) {
    throw normalizeAxiosError(error);
  }
}
