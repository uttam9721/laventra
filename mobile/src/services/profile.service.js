import { ENV } from '@/constants/env';
import { apiClient } from './api.client';

const delay = (ms) => new Promise((res) => setTimeout(res, ms));

export const profileService = {
  async getMyProfile() {
    if (ENV.USE_MOCK_API) return null;
    return apiClient.request('/profiles/me');
  },

  async saveProfile(profile) {
    if (!ENV.USE_MOCK_API) {
      return apiClient.request('/profiles/me', {
        method: 'PUT',
        body: JSON.stringify(profile),
      });
    }
    await delay(250);
    return {
      success: true,
      data: {
        ...profile,
        updatedAt: new Date().toISOString(),
      },
      message: 'Profile saved locally',
      timestamp: new Date().toISOString(),
    };
  },

  async uploadDemoPhoto(localUri) {
    if (!ENV.USE_MOCK_API) {
      const formData = new FormData();
      const filename = localUri.split('/').pop() || `photo_${Date.now()}.jpg`;
      formData.append('photo', {
        uri: localUri,
        name: filename,
        type: 'image/jpeg',
      });
      return apiClient.request('/profiles/me/photos', {
        method: 'POST',
        body: formData,
      });
    }
    await delay(200);
    return {
      success: true,
      data: { url: localUri },
      timestamp: new Date().toISOString(),
    };
  },

  async requestDemoVerification() {
    if (!ENV.USE_MOCK_API) {
      return apiClient.request('/profiles/me/verify', {
        method: 'POST',
      });
    }
    await delay(400);
    return {
      success: true,
      data: { status: 'verified' },
      message: 'Verification badge enabled.',
      timestamp: new Date().toISOString(),
    };
  },

  async updateSettings(payload) {
    if (ENV.USE_MOCK_API) return { success: true, data: payload };
    return apiClient.request('/profiles/me/settings', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  async deleteAccount() {
    if (ENV.USE_MOCK_API) return { success: true, data: { deleted: true } };
    return apiClient.request('/profiles/me', { method: 'DELETE' });
  },
};
