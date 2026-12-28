import { ENV } from '@/constants/env';
import { apiClient } from './api.client';

export function attachLocalPhotos(candidate) {
  return candidate;
}

export const matchService = {
  getDiscoverFeed() {
    return [];
  },

  async fetchDiscoverFeedRemote(page = 1, limit = 20) {
    if (ENV.USE_MOCK_API) return null;
    const res = await apiClient.request(`/matches/discover?page=${page}&limit=${limit}`);
    if (res.success && Array.isArray(res.data)) {
      res.data = res.data.map(attachLocalPhotos);
    }
    return res;
  },

  async searchProfilesRemote(filters) {
    if (ENV.USE_MOCK_API) return null;
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (v !== '' && v !== null && v !== undefined) {
        params.append(k, String(v));
      }
    });
    const res = await apiClient.request(`/matches/search?${params.toString()}`);
    if (res.success && Array.isArray(res.data)) {
      res.data = res.data.map(attachLocalPhotos);
    }
    return res;
  },

  searchProfiles() {
    return [];
  },

  getProfileById(id, remotePool = []) {
    return remotePool.find((p) => p.id === id || p.seedKey === id);
  },

  async fetchProfileByIdRemote(id) {
    if (ENV.USE_MOCK_API) return null;
    const res = await apiClient.request(`/matches/${id}`);
    if (res.success && res.data) {
      res.data = attachLocalPhotos(res.data);
    }
    return res;
  },

  async toggleShortlistRemote(id) {
    if (ENV.USE_MOCK_API) return null;
    return apiClient.request(`/matches/shortlist/${id}`, { method: 'POST' });
  },

  async fetchShortlistRemote() {
    if (ENV.USE_MOCK_API) return null;
    const res = await apiClient.request('/matches/shortlist');
    if (res.success && res.data?.profiles) {
      res.data.profiles = res.data.profiles.map(attachLocalPhotos);
    }
    return res;
  },

  async fetchWhoLikedMeRemote() {
    if (ENV.USE_MOCK_API) return null;
    const res = await apiClient.request('/matches/who-liked-me?limit=50');
    if (res.success && res.data?.profiles) {
      res.data.profiles = res.data.profiles.map(attachLocalPhotos);
    }
    return res;
  },

  async skipProfileRemote(id) {
    if (ENV.USE_MOCK_API) return null;
    return apiClient.request(`/matches/skip/${id}`, { method: 'POST' });
  },

  async resetSkippedRemote() {
    if (ENV.USE_MOCK_API) return null;
    return apiClient.request('/matches/skip', { method: 'DELETE' });
  },

  async blockProfileRemote(id) {
    if (ENV.USE_MOCK_API) return null;
    return apiClient.request(`/matches/block/${id}`, { method: 'POST' });
  },

  async unblockProfileRemote(id) {
    if (ENV.USE_MOCK_API) return null;
    return apiClient.request(`/matches/block/${id}`, { method: 'DELETE' });
  },

  async getBlockedProfilesRemote() {
    if (ENV.USE_MOCK_API) return null;
    return apiClient.request('/matches/blocked');
  },

  async getReportedProfilesRemote() {
    if (ENV.USE_MOCK_API) return null;
    return apiClient.request('/matches/reported');
  },

  async reportProfileRemote(id, reason) {
    if (ENV.USE_MOCK_API) return null;
    return apiClient.request(`/matches/report/${id}`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    });
  },

  async fetchInterestsRemote() {
    if (ENV.USE_MOCK_API) return null;
    return apiClient.request('/interests');
  },

  async sendInterestRemote(targetProfileId, note) {
    if (!ENV.USE_MOCK_API) {
      return apiClient.request('/interests', {
        method: 'POST',
        body: JSON.stringify({ targetProfileId, note }),
      });
    }
    const now = new Date().toISOString();
    return {
      success: true,
      data: {
        id: `int_sent_${targetProfileId}_${Date.now()}`,
        profileId: targetProfileId,
        direction: 'sent',
        status: 'pending',
        note,
        createdAt: now,
        updatedAt: now,
      },
    };
  },

  async sendSuperLikeRemote(targetProfileId, note) {
    if (!ENV.USE_MOCK_API) {
      return apiClient.request('/interests/super-like', {
        method: 'POST',
        body: JSON.stringify({ targetProfileId, note }),
      });
    }
    const now = new Date().toISOString();
    return {
      success: true,
      data: {
        id: `int_super_${targetProfileId}_${Date.now()}`,
        profileId: targetProfileId,
        direction: 'sent',
        status: 'pending',
        isSuperLike: true,
        note,
        createdAt: now,
        updatedAt: now,
      },
    };
  },

  async respondInterestRemote(interestId, action) {
    if (ENV.USE_MOCK_API) return null;
    return apiClient.request(`/interests/${interestId}`, {
      method: 'PATCH',
      body: JSON.stringify({ action }),
    });
  },
};
