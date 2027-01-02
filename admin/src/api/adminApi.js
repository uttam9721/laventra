import axios from 'axios';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1';
const REQUEST_TIMEOUT_MS = 90000;

export const ADMIN_TOKEN_KEY = 'thelaventra_admin_token';

/**
 * Custom error for Admin API failures with HTTP status and error code.
 */
export class AdminApiError extends Error {
  constructor(message, status = 500, code = 'API_ERROR') {
    super(message);
    this.name = 'AdminApiError';
    this.status = status;
    this.code = code;
  }
}

const adminAxios = axios.create({
  baseURL: API_BASE_URL,
  timeout: REQUEST_TIMEOUT_MS,
  headers: {
    'Content-Type': 'application/json',
  },
});

adminAxios.interceptors.request.use((config) => {
  const token = window.localStorage.getItem(ADMIN_TOKEN_KEY);
  if (token) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

adminAxios.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error?.response?.status === 401) {
      window.localStorage.removeItem(ADMIN_TOKEN_KEY);
    }
    return Promise.reject(error);
  },
);

function cleanParams(params = {}) {
  const out = {};
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      out[key] = value;
    }
  });
  return out;
}

async function request(method, path, { params, body, headers = {}, signal } = {}) {
  try {
    const res = await adminAxios.request({
      method,
      url: path,
      params: cleanParams(params),
      data: body,
      headers,
      signal,
    });
    const payload = res.data;
    return payload?.data ?? payload;
  } catch (err) {
    if (axios.isCancel(err) || err?.code === 'ERR_CANCELED') {
      const cancelErr = new AdminApiError('Request canceled', 499, 'CANCELED');
      cancelErr.name = 'AbortError';
      throw cancelErr;
    }
    if (err?.code === 'ECONNABORTED') {
      throw new AdminApiError('Request timed out. Please try again.', 408, 'TIMEOUT');
    }
    const status = err?.response?.status || 500;
    const payload = err?.response?.data;
    const message =
      payload?.error?.message ||
      payload?.message ||
      err?.message ||
      `Request failed (${status})`;
    throw new AdminApiError(message, status, payload?.error?.code);
  }
}

const http = {
  get: (path, params, options = {}) => request('GET', path, { params, ...options }),
  post: (path, body) => request('POST', path, { body }),
  patch: (path, body) => request('PATCH', path, { body }),
  delete: (path) => request('DELETE', path),
};

export const adminApi = {
  login: (email, password) => http.post('/admin/login', { email, password }),
  verifyLogin2FA: (tempToken, code) =>
    http.post('/admin/login/verify-2fa', { tempToken, code }),
  get2FAStatus: () => http.get('/admin/2fa/status'),
  setup2FA: () => http.post('/admin/2fa/setup'),
  verify2FASetup: (code) => http.post('/admin/2fa/verify-setup', { code }),
  disable2FA: (password, code) => http.post('/admin/2fa/disable', { password, code }),
  getDashboard: () => http.get('/admin/dashboard'),

  getUsers: (params, options) => http.get('/admin/users', params, options),
  getDeletedUsers: (params, options) => http.get('/admin/deleted-users', params, options),
  getDeletedUser: (id) => http.get(`/admin/deleted-users/${id}`),
  createUser: (payload) => http.post('/admin/users', payload),
  getUser: (id) => http.get(`/admin/users/${id}`),
  updateUser: (id, payload) => http.patch(`/admin/users/${id}`, payload),

  getVerifications: (params) => http.get('/admin/verifications', params),
  decideVerification: (id, decision) =>
    http.post(`/admin/verifications/${id}/decision`, { decision }),

  getReports: (params) => http.get('/admin/reports', params),
  updateReport: (id, status) => http.patch(`/admin/reports/${id}`, { status }),

  getMatches: (params) => http.get('/admin/matches', params),
  getPayments: (params) => http.get('/admin/payments', params),

  getConfig: () => http.get('/admin/config'),
  savePlan: (payload) => http.post('/admin/plans', payload),
  deletePlan: (id) => http.delete(`/admin/plans/${encodeURIComponent(id)}`),
  saveCoupon: (payload) => http.post('/admin/coupons', payload),
  deleteCoupon: (code) => http.delete(`/admin/coupons/${encodeURIComponent(code)}`),
  saveContent: (payload) => http.post('/admin/content', payload),
  inviteRole: (payload) => http.post('/admin/roles', payload),
  updateSettings: (payload) => http.patch('/admin/settings', payload),

  getLocations: (params) => http.get('/admin/locations', params),
  createLocation: (payload) => http.post('/admin/locations', payload),
  updateLocation: (id, payload) => http.patch(`/admin/locations/${id}`, payload),
  toggleStateLocations: (stateCode, payload) =>
    http.patch(`/admin/locations/state/${encodeURIComponent(stateCode)}`, payload),
  deleteLocation: (id) => http.delete(`/admin/locations/${id}`),
  getWaitlist: (params) => http.get('/admin/waitlist', params),

  getTestimonials: (params) => http.get('/admin/testimonials', params),
  updateTestimonialStatus: (id, payload) => http.patch(`/admin/testimonials/${id}`, payload),
  deleteTestimonial: (id) => http.delete(`/admin/testimonials/${id}`),
};
