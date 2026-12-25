import { ENV } from '@/constants/env';
import { DEMO_PROFILES } from '@/data/profiles';
import { calculateMatchPercentage } from '@/utils/matching';
import { apiClient } from './api.client';

export function attachLocalPhotos(candidate) {
  if (!candidate) return candidate;
  if (candidate.photos && candidate.photos.length > 0) return candidate;
  const key = candidate.seedKey || candidate.id;
  const localMatch = DEMO_PROFILES.find(
    (d) => d.id === key || d.name === candidate.name,
  );
  if (localMatch) {
    return { ...candidate, photos: localMatch.photos };
  }
  const femalePool = DEMO_PROFILES.filter(
    (d) => d.gender === 'Female' && d.photos && d.photos.length > 0,
  );
  if (femalePool.length > 0) {
    const numMatch = String(key).match(/\d+/);
    const idx = numMatch ? Number(numMatch[0]) % femalePool.length : 0;
    return { ...candidate, photos: femalePool[idx].photos };
  }
  return candidate;
}

export const matchService = {
  getDiscoverFeed(user, skippedIds, blockedIds) {
    const userGender = user.gender ?? 'Male';
    const targetGender = userGender === 'Male' ? 'Female' : 'Male';
    const userCity = String(user?.city || '').trim().toLowerCase();
    const userState = String(user?.state || '').trim().toLowerCase();
    return DEMO_PROFILES.filter(
      (p) =>
        p.gender === targetGender &&
        !skippedIds.includes(p.id) &&
        !blockedIds.includes(p.id),
    )
      .map((profile) => {
        const candCity = String(profile.city || '').trim().toLowerCase();
        const candState = String(profile.state || '').trim().toLowerCase();
        const locationRank =
          userCity && candCity && (candCity === userCity || candCity.includes(userCity) || userCity.includes(candCity))
            ? 2
            : userState && candState && candState === userState
              ? 1
              : 0;
        return {
          ...profile,
          matchPercentage: calculateMatchPercentage(profile, user),
          sameLocation: locationRank > 0,
          _locationRank: locationRank,
        };
      })
      .sort((a, b) => (b._locationRank - a._locationRank) || (b.matchPercentage - a.matchPercentage))
      .map(({ _locationRank, ...rest }) => rest);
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

  searchProfiles(filters, user, blockedIds) {
    const q = filters.query.trim().toLowerCase();
    const cityFilter = filters.city.trim().toLowerCase();
    const communityFilter = filters.community.trim().toLowerCase();
    const educationFilter = filters.education.trim().toLowerCase();
    const professionFilter = filters.profession.trim().toLowerCase();
    return DEMO_PROFILES.filter((p) => {
      if (blockedIds.includes(p.id)) return false;
      if (q) {
        const haystack = `${p.name} ${p.city} ${p.state} ${p.profession} ${p.community} ${p.religion} ${p.education}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      if (filters.religion !== 'All' && p.religion !== filters.religion) return false;
      if (filters.maritalStatus !== 'All' && p.maritalStatus !== filters.maritalStatus) return false;
      if (cityFilter && !p.city.toLowerCase().includes(cityFilter)) return false;
      if (communityFilter && !p.community.toLowerCase().includes(communityFilter)) return false;
      if (
        educationFilter &&
        educationFilter !== 'any' &&
        !p.education.toLowerCase().includes(educationFilter)
      ) {
        return false;
      }
      if (professionFilter && !p.profession.toLowerCase().includes(professionFilter)) return false;
      if (p.age < filters.ageMin || p.age > filters.ageMax) return false;
      if (p.heightInches < filters.heightMinInches || p.heightInches > filters.heightMaxInches) {
        return false;
      }
      if (filters.verifiedOnly && !p.verified) return false;
      return true;
    })
      .map((profile) => ({
        ...profile,
        matchPercentage: calculateMatchPercentage(profile, user),
      }))
      .sort((a, b) => b.matchPercentage - a.matchPercentage);
  },

  getProfileById(id, remotePool = []) {
    const fromRemote = remotePool.find((p) => p.id === id || p.seedKey === id);
    if (fromRemote) return attachLocalPhotos(fromRemote);
    return DEMO_PROFILES.find((p) => p.id === id);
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
