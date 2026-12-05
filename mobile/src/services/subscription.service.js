import { ENV } from '@/constants/env';
import { MEMBERSHIP_PLANS } from '@/data/plans';
import { apiClient } from './api.client';

export const subscriptionService = {
  async getPlans() {
    if (!ENV.USE_MOCK_API) {
      return apiClient.request('/subscriptions/plans');
    }
    return {
      success: true,
      data: MEMBERSHIP_PLANS,
      timestamp: new Date().toISOString(),
    };
  },

  async selectDemoPlan(tier) {
    if (!ENV.USE_MOCK_API) {
      return apiClient.request('/subscriptions/select', {
        method: 'POST',
        body: JSON.stringify({ tier }),
      });
    }
    return {
      success: true,
      data: {
        currentTier: tier,
        activatedAt: new Date().toISOString(),
        isDemoPlan: true,
      },
      message: `${tier.toUpperCase()} demo plan preview activated (no payment charged).`,
      timestamp: new Date().toISOString(),
    };
  },
};
