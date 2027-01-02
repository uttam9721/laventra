import { apiRequest } from './client';

export const healthApi = {
  check: () => apiRequest('/health', { auth: false }),
};

export const authApi = {
  register: (payload) =>
    apiRequest('/auth/register', {
      method: 'POST',
      auth: false,
      body: payload,
    }),
  login: (email, password) =>
    apiRequest('/auth/login', {
      method: 'POST',
      auth: false,
      body: { email, password },
    }),
  forgotPassword: (payload) =>
    apiRequest('/auth/forgot-password', {
      method: 'POST',
      auth: false,
      body:
        typeof payload === 'string'
          ? payload.includes('@')
            ? { email: payload }
            : { phone: payload.replace(/\D/g, '').slice(-10), dialCode: '+91' }
          : payload,
    }),
  resetPassword: (payload) =>
    apiRequest('/auth/reset-password', {
      method: 'POST',
      auth: false,
      body: payload,
    }),
  sendEmailOtp: (email, intent = 'login', extra = {}) =>
    apiRequest('/auth/send-email-otp', {
      method: 'POST',
      auth: false,
      body: { email, intent, ...extra },
    }),
  verifyEmailOtp: (email, otp, intent = 'login') =>
    apiRequest('/auth/verify-email-otp', {
      method: 'POST',
      auth: false,
      body: { email, otp, intent },
    }),
  sendOtp: (phone, dialCode = '+91', extra = {}) =>
    apiRequest('/auth/send-otp', {
      method: 'POST',
      auth: false,
      body: { dialCode, phone, ...extra },
    }),
  verifyOtp: (phone, otp, dialCode = '+91', extra = {}) =>
    apiRequest('/auth/verify-otp', {
      method: 'POST',
      auth: false,
      body: { dialCode, phone, otp, ...extra },
    }),
  refresh: (refreshToken) =>
    apiRequest('/auth/refresh', {
      method: 'POST',
      auth: false,
      body: { refreshToken },
    }),
  logout: () => apiRequest('/auth/logout', { method: 'POST' }),
  me: () => apiRequest('/auth/me'),
};

export const profilesApi = {
  getRegistrationSteps: () => apiRequest('/profiles/registration-steps', { auth: false }),
  getMe: () => apiRequest('/profiles/me'),
  updateMe: (payload) =>
    apiRequest('/profiles/me', { method: 'PUT', body: payload }),
  uploadPhoto: (file) => {
    const formData = new FormData();
    formData.append('photo', file);
    return apiRequest('/profiles/me/photos', {
      method: 'POST',
      body: formData,
    });
  },
  verifyMe: () => apiRequest('/profiles/me/verify', { method: 'POST' }),
  updateSettings: (settings) =>
    apiRequest('/profiles/me/settings', { method: 'PATCH', body: settings }),
  recordView: (id) => apiRequest(`/profiles/${id}/view`, { method: 'POST' }),
  getViews: () => apiRequest('/profiles/me/views'),
  updateLocation: (payload) =>
    apiRequest('/profiles/me/location', { method: 'POST', body: payload }),
  deleteMe: () => apiRequest('/profiles/me', { method: 'DELETE' }),
};

export const matchesApi = {
  discover: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') qs.set(k, String(v));
    });
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return apiRequest(`/matches/discover${suffix}`);
  },
  mutual: () => apiRequest('/matches/mutual'),
  nearby: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') qs.set(k, String(v));
    });
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return apiRequest(`/matches/nearby${suffix}`);
  },
  search: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') qs.set(k, String(v));
    });
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return apiRequest(`/matches/search${suffix}`);
  },
  getShortlist: () => apiRequest('/matches/shortlist'),
  getWhoLikedMe: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') qs.set(k, String(v));
    });
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return apiRequest(`/matches/who-liked-me${suffix}`);
  },
  toggleShortlist: (id) =>
    apiRequest(`/matches/shortlist/${id}`, { method: 'POST' }),
  skip: (id) => apiRequest(`/matches/skip/${id}`, { method: 'POST' }),
  resetSkips: () => apiRequest('/matches/skip', { method: 'DELETE' }),
  getBlocked: () => apiRequest('/matches/blocked'),
  block: (id) => apiRequest(`/matches/block/${id}`, { method: 'POST' }),
  unblock: (id) => apiRequest(`/matches/block/${id}`, { method: 'DELETE' }),
  report: (id, reason) =>
    apiRequest(`/matches/report/${id}`, { method: 'POST', body: { reason } }),
  requestPhotoAccess: (id) =>
    apiRequest(`/matches/${id}/photo-request`, { method: 'POST' }),
  getPhotoRequests: () => apiRequest('/matches/photo-requests'),
  respondPhotoAccess: (requesterUserId, action) =>
    apiRequest('/matches/photo-request', {
      method: 'PATCH',
      body: { requesterUserId, action },
    }),
  getById: (id) => apiRequest(`/matches/${id}`),
};

export const interestsApi = {
  list: () => apiRequest('/interests'),
  send: (targetProfileId, note = '') =>
    apiRequest('/interests', {
      method: 'POST',
      body: { targetProfileId, note },
    }),
  superLike: (targetProfileId, note = '') =>
    apiRequest('/interests/super-like', {
      method: 'POST',
      body: { targetProfileId, note },
    }),
  respond: (id, action) =>
    apiRequest(`/interests/${id}`, {
      method: 'PATCH',
      body: { action },
    }),
};

export const chatsApi = {
  list: () => apiRequest('/chats'),
  markRead: (profileId) =>
    apiRequest(`/chats/${profileId}/read`, { method: 'PATCH' }),
  sendMessage: (profileId, text) =>
    apiRequest(`/chats/${profileId}/messages`, {
      method: 'POST',
      body: { text },
    }),
  editMessage: (profileId, messageId, text) =>
    apiRequest(`/chats/${profileId}/messages/${messageId}`, {
      method: 'PATCH',
      body: { text },
    }),
  deleteMessage: (profileId, messageId, scope = 'everyone') =>
    apiRequest(`/chats/${profileId}/messages/${messageId}?scope=${encodeURIComponent(scope)}`, {
      method: 'DELETE',
    }),
  clearThread: (profileId) =>
    apiRequest(`/chats/${profileId}`, {
      method: 'DELETE',
    }),
};

export const subscriptionsApi = {
  getPlans: () => apiRequest('/subscriptions/plans', { auth: false }),
  getMe: () => apiRequest('/subscriptions/me'),
  activateBoost: () => apiRequest('/subscriptions/boost', { method: 'POST' }),
  validateCoupon: (code, tier = 'gold', billing = 'monthly') =>
    apiRequest('/subscriptions/validate-coupon', {
      method: 'POST',
      body: { code, tier, billing },
    }),
  createPaymentIntent: (tier, billing = 'monthly', couponCode) =>
    apiRequest('/subscriptions/create-payment-intent', {
      method: 'POST',
      body: { tier, billing, ...(couponCode ? { couponCode } : {}) },
    }),
  confirmPayment: (tier, paymentIntentId) =>
    apiRequest('/subscriptions/confirm-payment', {
      method: 'POST',
      body: { tier, paymentIntentId },
    }),
  history: () => apiRequest('/subscriptions/history'),
  selectPlan: (tier, billing = 'monthly') =>
    apiRequest('/subscriptions/select', {
      method: 'POST',
      body: { tier, billing },
    }),
  cancel: async () => {
    try {
      return await apiRequest('/subscriptions/cancel', { method: 'POST' });
    } catch (error) {
      // Keep cancellation working while an older API deployment lacks the cancel route.
      if (error.status !== 404) throw error;
      const result = await subscriptionsApi.selectPlan('free');
      const data = result?.data || result || {};
      return {
        ...result,
        data: {
          ...data,
          canceledAt: data.canceledAt || new Date().toISOString(),
          accessEndsImmediately: true,
          refundIssued: false,
        },
        message: result?.message || 'Membership cancelled. Your plan is now Free.',
      };
    }
  },
};

export const locationsApi = {
  getAvailable: () => apiRequest('/locations/available', { auth: false }),
  getStates: () => apiRequest('/locations/states', { auth: false }),
  getCitiesByState: (stateCode) =>
    apiRequest(`/locations/cities/${encodeURIComponent(stateCode)}`, { auth: false }),
  validate: (payload) =>
    apiRequest('/locations/validate', { auth: false, method: 'POST', body: payload }),
  joinWaitlist: (payload) =>
    apiRequest('/waitlist', { auth: false, method: 'POST', body: payload }),
};

export const boostApi = {
  activate: () => apiRequest('/boost/activate', { method: 'POST' }),
  getStatus: () => apiRequest('/boost/status'),
  getUsage: () => apiRequest('/boost/usage'),
  getHistory: () => apiRequest('/boost/history'),
};

export const notificationsApi = {
  list: () => apiRequest('/notifications'),
  readAll: () => apiRequest('/notifications/read-all', { method: 'PATCH' }),
  readOne: (id) => apiRequest(`/notifications/${id}/read`, { method: 'PATCH' }),
  clearAll: () => apiRequest('/notifications', { method: 'DELETE' }),
  registerFcmToken: (payload) =>
    apiRequest('/notifications/fcm-token', { method: 'POST', body: payload }),
  removeFcmToken: (payload) =>
    apiRequest('/notifications/fcm-token', { method: 'DELETE', body: payload }),
  getPreferences: () => apiRequest('/notifications/preferences'),
  updatePreferences: (prefs) =>
    apiRequest('/notifications/preferences', { method: 'PATCH', body: prefs }),
};

export const testimonialsApi = {
  getPublic: (limit = 24) =>
    apiRequest(`/testimonials/public?limit=${limit}`, { auth: false }),
  getMine: () => apiRequest('/testimonials/mine'),
  submit: (payload) =>
    apiRequest('/testimonials', {
      method: 'POST',
      body: payload,
    }),
  updateMine: (payload) =>
    apiRequest('/testimonials/mine', {
      method: 'PATCH',
      body: payload,
    }),
  deleteMine: () =>
    apiRequest('/testimonials/mine', {
      method: 'DELETE',
    }),
};
