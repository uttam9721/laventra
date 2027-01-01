import { ENV } from '@/constants/env';
import {
  deleteSecureItem,
  getSecureItem,
  setSecureItem,
  STORAGE_KEYS,
} from '@/utils/storage';
import { apiClient } from './api.client';

const delay = (ms) => new Promise((res) => setTimeout(res, ms));

/**
 * Authentication Service (Resend Email OTP + JWT).
 * Uses real Express /auth endpoints when ENV.USE_MOCK_API is false.
 */
export const authService = {
  async registerWithEmail(payload) {
    const res = await apiClient.request('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (res.success && res.data?.session) {
      const { session } = res.data;
      await setSecureItem(STORAGE_KEYS.AUTH_SESSION, JSON.stringify(session));
      apiClient.setTokens(session.accessToken, session.refreshToken);
    }
    return res;
  },

  async loginWithEmail(payload) {
    const res = await apiClient.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (res.success && res.data?.session) {
      const { session } = res.data;
      await setSecureItem(STORAGE_KEYS.AUTH_SESSION, JSON.stringify(session));
      apiClient.setTokens(session.accessToken, session.refreshToken);
    }
    return res;
  },

  async forgotPassword(payload) {
    return apiClient.request('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async resetPassword(payload) {
    return apiClient.request('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async sendEmailOtp(payload) {
    return apiClient.request('/auth/send-email-otp', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async verifyEmailOtp(payload) {
    const res = await apiClient.request('/auth/verify-email-otp', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (res.success && res.data?.session) {
      const { session } = res.data;
      await setSecureItem(STORAGE_KEYS.AUTH_SESSION, JSON.stringify(session));
      apiClient.setTokens(session.accessToken, session.refreshToken);
    }
    return res;
  },

  /* Twilio OTP methods kept for future use
  */
  async sendOtp(payload) {
    if (!ENV.USE_MOCK_API) {
      return apiClient.request('/auth/send-otp', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    }

    await delay(500);
    const cleaned = payload.phone.replace(/\D/g, '');
    const masked =
      cleaned.length >= 4
        ? `${payload.dialCode} ******${cleaned.slice(-4)}`
        : `${payload.dialCode} ${cleaned}`;
    return {
      success: true,
      data: {
        otpSent: true,
        expiresInSeconds: 120,
        maskedPhone: masked,
        demoHint: `Demo OTP is ${ENV.DEMO_OTP}`,
      },
      message: 'Demo OTP sent',
      timestamp: new Date().toISOString(),
    };
  },

  async verifyOtp(payload, hasCompletedProfile) {
    if (!ENV.USE_MOCK_API) {
      const res = await apiClient.request('/auth/verify-otp', {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      if (res.success && res.data?.session) {
        const { session } = res.data;
        await setSecureItem(STORAGE_KEYS.AUTH_SESSION, JSON.stringify(session));
        apiClient.setTokens(session.accessToken, session.refreshToken);
      }
      return res;
    }

    await delay(550);
    if (payload.otp.trim() !== ENV.DEMO_OTP) {
      return {
        success: false,
        data: undefined,
        error: {
          code: 'INVALID_OTP',
          message: `Invalid OTP. For this demo, please enter ${ENV.DEMO_OTP}.`,
          field: 'otp',
        },
        timestamp: new Date().toISOString(),
      };
    }

    const session = {
      userId: `demo_user_${payload.phone.slice(-4)}`,
      phone: payload.phone,
      dialCode: payload.dialCode,
      accessToken: `demo_jwt_${Date.now()}`,
      refreshToken: `demo_refresh_${Date.now()}`,
      isDemo: true,
      authenticatedAt: new Date().toISOString(),
    };
    await setSecureItem(STORAGE_KEYS.AUTH_SESSION, JSON.stringify(session));
    apiClient.setTokens(session.accessToken, session.refreshToken);

    return {
      success: true,
      data: {
        session,
        hasCompletedProfile,
      },
      timestamp: new Date().toISOString(),
    };
  },

  async fetchMe() {
    if (ENV.USE_MOCK_API) return null;
    return apiClient.request('/auth/me');
  },

  async restoreSession() {
    try {
      const raw = await getSecureItem(STORAGE_KEYS.AUTH_SESSION);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      apiClient.setTokens(parsed.accessToken, parsed.refreshToken);
      return parsed;
    } catch {
      return null;
    }
  },

  async logout() {
    if (!ENV.USE_MOCK_API && apiClient.accessToken) {
      await apiClient.request('/auth/logout', { method: 'POST' }).catch(() => {});
    }
    await deleteSecureItem(STORAGE_KEYS.AUTH_SESSION);
    apiClient.setTokens(null, null);
  },
};
