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
      meta: { gateway: 'cashfree', cashfreeConfigured: false },
      timestamp: new Date().toISOString(),
    };
  },

  async getMe() {
    if (!ENV.USE_MOCK_API) {
      return apiClient.request('/subscriptions/me');
    }
    return {
      success: true,
      data: { tier: 'free', status: 'free' },
      timestamp: new Date().toISOString(),
    };
  },

  async activateBoost() {
    if (!ENV.USE_MOCK_API) {
      return apiClient.request('/subscriptions/boost', { method: 'POST' });
    }
    return { success: true, data: { boostedUntil: new Date(Date.now() + 1800000).toISOString() } };
  },

  async validateCoupon(code, tier = 'gold', billing = 'monthly') {
    if (!ENV.USE_MOCK_API) {
      return apiClient.request('/subscriptions/validate-coupon', {
        method: 'POST',
        body: JSON.stringify({ code, tier, billing }),
      });
    }
    return {
      success: true,
      data: { code: String(code || '').toUpperCase(), discount: '20% off', discountType: 'percent', discountValue: 20 },
    };
  },

  async createPaymentIntent(tier, billing = 'monthly', couponCode) {
    if (!ENV.USE_MOCK_API) {
      return apiClient.request('/subscriptions/create-payment-intent', {
        method: 'POST',
        body: JSON.stringify({ tier, billing, ...(couponCode ? { couponCode } : {}) }),
      });
    }

    const plan = MEMBERSHIP_PLANS.find((p) => p.id === tier);
    const monthly = plan?.priceMonthlyInr ?? 0;
    const amountInr =
      monthly <= 0
        ? 0
        : billing === 'weekly'
          ? (plan?.priceWeeklyInr ?? Math.max(1, Math.round(monthly * 0.35)))
          : billing === 'annual'
            ? Math.round(monthly * 0.8) * 12
            : monthly;
    const id = `pi_mock_${Date.now()}`;
    return {
      success: true,
      data: {
        mode: 'cashfree_test_fallback',
        tier,
        billing,
        amountInr,
        currency: 'inr',
        paymentIntentId: id,
        clientSecret: `${id}_secret_mock`,
        demoHint: 'Local offline Cashfree test preview',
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
