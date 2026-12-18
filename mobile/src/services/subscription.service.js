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
      meta: { gateway: 'stripe', stripeConfigured: false },
      timestamp: new Date().toISOString(),
    };
  },

  async createPaymentIntent(tier) {
    if (!ENV.USE_MOCK_API) {
      return apiClient.request('/subscriptions/create-payment-intent', {
        method: 'POST',
        body: JSON.stringify({ tier }),
      });
    }

    const plan = MEMBERSHIP_PLANS.find((p) => p.id === tier);
    const id = `pi_mock_${Date.now()}`;
    return {
      success: true,
      data: {
        mode: 'stripe_test_fallback',
        tier,
        amountInr: plan?.priceMonthlyInr ?? 0,
        currency: 'inr',
        paymentIntentId: id,
        clientSecret: `${id}_secret_mock`,
        demoHint: 'Local offline Stripe test preview',
      },
      timestamp: new Date().toISOString(),
    };
  },

  async confirmPayment(tier, paymentIntentId) {
    if (!ENV.USE_MOCK_API) {
      return apiClient.request('/subscriptions/confirm-payment', {
        method: 'POST',
        body: JSON.stringify({ tier, paymentIntentId }),
      });
    }

    return {
      success: true,
      data: {
        currentTier: tier,
        activatedAt: new Date().toISOString(),
        paymentIntentId,
        paymentStatus: 'succeeded',
        isDemoPlan: true,
      },
      timestamp: new Date().toISOString(),
    };
  },

  async getPaymentHistory() {
    if (ENV.USE_MOCK_API) {
      return { success: true, data: [] };
    }
    return apiClient.request('/subscriptions/history');
  },

  async cancel() {
    if (!ENV.USE_MOCK_API) {
      try {
        return await apiClient.request('/subscriptions/cancel', { method: 'POST' });
      } catch (error) {
        if (error?.response?.status !== 404) throw error;
        const result = await subscriptionService.selectDemoPlan('free');
        return {
          ...result,
          data: {
            ...(result?.data || {}),
            canceledAt: new Date().toISOString(),
          },
          message: result?.message || 'Membership cancelled. Your plan is now Free.',
        };
      }
    }
    return {
      success: true,
      data: { currentTier: 'free', canceledAt: new Date().toISOString() },
      message: 'Membership cancelled. Your plan is now Free.',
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
      timestamp: new Date().toISOString(),
    };
  },
};
