const crypto = require('crypto');
const { env } = require('../config/env');
const { logger } = require('../config/logger');
const { ApiError } = require('../middlewares/error.middleware');
const Payment = require('../models/Payment.model');
const User = require('../models/User.model');
const {
  activateSubscriptionForUser,
  normalizeTier,
} = require('./subscription.service');

const CASHFREE_API_VERSION = '2023-08-01';

function getCashfreeBaseUrl() {
  return env.CASHFREE_ENV === 'production'
    ? 'https://api.cashfree.com/pg'
    : 'https://sandbox.cashfree.com/pg';
}

function getCashfreeHeaders() {
  return {
    'x-client-id': env.CASHFREE_APP_ID,
    'x-client-secret': env.CASHFREE_SECRET_KEY,
    'x-api-version': CASHFREE_API_VERSION,
    'Content-Type': 'application/json',
  };
}

function sanitizeCustomerPhone(user) {
  const digits = String(user?.phone || user?.e164Phone || '').replace(/\D/g, '');
  if (digits.length >= 10) return digits.slice(-10);
  return '9999999999';
}

/**
 * Creates a Cashfree PG Order (returns payment_session_id & order_id).
 * Falls back cleanly to a local test order in development when CASHFREE_APP_ID / CASHFREE_SECRET_KEY are empty.
 */
async function createPaymentIntent({ user, plan, billing = 'monthly', amountOverrideInr = null, couponCode = null }) {
  const baseAmountInr =
    plan.priceMonthlyInr <= 0
      ? 0
      : billing === 'weekly'
        ? (plan.priceWeeklyInr ?? Math.max(1, Math.round(plan.priceMonthlyInr * 0.35)))
        : billing === 'annual'
          ? Math.round(plan.priceMonthlyInr * 0.8) * 12
          : plan.priceMonthlyInr;
  const effectiveAmountInr =
    typeof amountOverrideInr === 'number' && baseAmountInr > 0
      ? Math.max(1, Math.round(amountOverrideInr))
      : baseAmountInr;

  if (effectiveAmountInr <= 0) {
    const freeId = `free_${user._id}_${Date.now()}`;
    return {
      mode: 'free_tier',
      tier: plan.id,
      billing,
      amountInr: 0,
      currency: 'INR',
      orderId: freeId,
      paymentIntentId: freeId,
      paymentSessionId: null,
      cashfreeEnv: env.CASHFREE_ENV,
      appId: env.CASHFREE_APP_ID || null,
    };
  }

  const orderId = `cf_${String(user._id).slice(-6)}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

  if (env.hasCashfree) {
    const response = await fetch(`${getCashfreeBaseUrl()}/orders`, {
      method: 'POST',
      headers: getCashfreeHeaders(),
      body: JSON.stringify({
        order_id: orderId,
        order_amount: effectiveAmountInr,
        order_currency: 'INR',
        customer_details: {
          customer_id: String(user._id),
          customer_phone: sanitizeCustomerPhone(user),
          customer_name: user.name || 'Laventra Member',
          ...(user.email ? { customer_email: user.email } : {}),
        },
        order_note: `Laventra ${plan.name} Membership (${billing === 'annual' ? '1 Year' : billing === 'weekly' ? '1 Week' : '1 Month'})`,
        order_tags: {
          userId: String(user._id),
          tier: plan.id,
          billing,
        },
      }),
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.payment_session_id) {
      logger.error('Cashfree create order failed', { status: response.status, data });
      throw new ApiError(
        502,
        'CASHFREE_ORDER_FAILED',
        data.message || 'Unable to create Cashfree payment order.',
      );
    }

    await Payment.create({
      userId: user._id,
      tier: normalizeTier(plan.id),
      billing,
      amountInr: effectiveAmountInr,
      currency: 'INR',
      orderId: data.order_id || orderId,
      cfOrderId: data.cf_order_id ? String(data.cf_order_id) : undefined,
      paymentSessionId: data.payment_session_id,
      ...(couponCode ? { couponCode: String(couponCode).trim().toUpperCase() } : {}),
      status: 'requires_payment_method',
      mode: 'cashfree_live',
    });

    logger.info('Cashfree order created', {
      orderId: data.order_id || orderId,
      cfOrderId: data.cf_order_id,
      tier: plan.id,
      billing,
      amountInr: effectiveAmountInr,
      userId: String(user._id),
    });

    return {
      mode: 'cashfree_live',
      tier: plan.id,
      billing,
      amountInr: effectiveAmountInr,
      currency: 'INR',
      orderId: data.order_id || orderId,
      paymentIntentId: data.order_id || orderId,
      cfOrderId: data.cf_order_id ? String(data.cf_order_id) : null,
      paymentSessionId: data.payment_session_id,
      cashfreeEnv: env.CASHFREE_ENV,
      appId: env.CASHFREE_APP_ID || null,
    };
  }

  if (!env.CASHFREE_TEST_FALLBACK || env.NODE_ENV === 'production') {
    throw new ApiError(
      503,
      'CASHFREE_NOT_CONFIGURED',
      'Cashfree API keys are not configured on the server.',
    );
  }

  const testOrderId = `cf_test_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const testSessionId = `session_test_${testOrderId}`;

  await Payment.create({
    userId: user._id,
    tier: normalizeTier(plan.id),
    billing,
    amountInr: effectiveAmountInr,
    currency: 'INR',
    orderId: testOrderId,
    paymentSessionId: testSessionId,
    ...(couponCode ? { couponCode: String(couponCode).trim().toUpperCase() } : {}),
    status: 'requires_payment_method',
    mode: 'cashfree_test_fallback',
  });

  logger.warn('Cashfree keys not set — using local Cashfree test fallback order', {
    orderId: testOrderId,
    tier: plan.id,
    billing,
  });

  return {
    mode: 'cashfree_test_fallback',
    tier: plan.id,
    billing,
    amountInr: effectiveAmountInr,
    currency: 'INR',
    orderId: testOrderId,
    paymentIntentId: testOrderId,
    paymentSessionId: testSessionId,
    cashfreeEnv: env.CASHFREE_ENV,
    appId: env.CASHFREE_APP_ID || null,
    demoHint: 'Cashfree test fallback mode (add CASHFREE_APP_ID & CASHFREE_SECRET_KEY in server/.env for live Cashfree)',
  };
}

/**
 * Verifies a Cashfree order and activates the user's membership tier in MongoDB.
 */
async function confirmPaymentAndActivate({ userId, tier, orderId }) {
  const normalizedTier = normalizeTier(tier);
  if (normalizedTier === 'free') {
    const { snapshot } = await activateSubscriptionForUser({
      userId,
      tier: 'free',
      billing: 'monthly',
    });
    return {
      currentTier: snapshot.tier,
      activatedAt: snapshot.activatedAt,
      expiresAt: snapshot.expiresAt,
      subscription: snapshot,
      paymentStatus: 'succeeded',
      isDemoPlan: true,
    };
  }

  const payment = await Payment.findOne({ orderId, userId });
  if (!payment) {
    throw new ApiError(404, 'PAYMENT_NOT_FOUND', 'Payment order record not found');
  }

  // Idempotent return if this order was already verified and activated
  if (payment.status === 'succeeded') {
    const existingUser = await User.findById(userId);
    const { snapshot } = await activateSubscriptionForUser({
      userId,
      tier: normalizeTier(payment.tier || normalizedTier),
      billing: payment.billing || 'monthly',
    });
    return {
      currentTier: existingUser?.subscriptionTier || snapshot.tier,
      activatedAt: snapshot.activatedAt,
      expiresAt: snapshot.expiresAt,
      subscription: snapshot,
      orderId: payment.orderId,
      paymentIntentId: payment.orderId,
      paymentStatus: 'succeeded',
      mode: payment.mode,
      isDemoPlan: payment.mode !== 'cashfree_live',
      alreadyProcessed: true,
    };
  }

  if (env.hasCashfree && payment.mode === 'cashfree_live') {
    const response = await fetch(`${getCashfreeBaseUrl()}/orders/${encodeURIComponent(orderId)}`, {
      method: 'GET',
      headers: getCashfreeHeaders(),
    });
    const orderData = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new ApiError(
        502,
        'CASHFREE_VERIFY_FAILED',
        orderData.message || 'Unable to verify Cashfree order status.',
      );
    }

    const orderStatus = String(orderData.order_status || '').toUpperCase();
    payment.gatewayStatus = orderStatus;
    if (orderStatus !== 'PAID') {
      if (['EXPIRED', 'TERMINATED', 'CANCELLED', 'FAILED'].includes(orderStatus)) {
        payment.status = 'failed';
        await payment.save();
      }
      throw new ApiError(
        400,
        'PAYMENT_NOT_COMPLETED',
        `Cashfree order status is ${orderStatus || 'PENDING'}. Complete payment first.`,
      );
    }
    payment.status = 'succeeded';
  } else {
    payment.status = 'succeeded';
    payment.gatewayStatus = 'PAID';
  }

  await payment.save();

  const { snapshot } = await activateSubscriptionForUser({
    userId,
    tier: normalizeTier(payment.tier || normalizedTier),
    billing: payment.billing || 'monthly',
  });

  return {
    currentTier: snapshot.tier,
    activatedAt: snapshot.activatedAt,
    expiresAt: snapshot.expiresAt,
    subscription: snapshot,
    orderId: payment.orderId,
    paymentIntentId: payment.orderId,
    paymentStatus: payment.status,
    mode: payment.mode,
    isDemoPlan: payment.mode !== 'cashfree_live',
  };
}

async function handleCashfreeWebhook(rawBody, signature, timestamp) {
  const secret = env.CASHFREE_WEBHOOK_SECRET || env.CASHFREE_SECRET_KEY;
  if (!secret) {
    throw new ApiError(400, 'WEBHOOK_NOT_CONFIGURED', 'Cashfree webhook secret not configured');
  }

  if (!signature || !timestamp) {
    throw new ApiError(400, 'INVALID_WEBHOOK_HEADERS', 'Missing Cashfree webhook signature headers');
  }

  const rawString = Buffer.isBuffer(rawBody) ? rawBody.toString('utf8') : String(rawBody || '');
  const expectedSignature = crypto
    .createHmac('sha256', secret)
    .update(`${timestamp}${rawString}`)
    .digest('base64');

  const sigBuf = Buffer.from(String(signature));
  const expBuf = Buffer.from(expectedSignature);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    throw new ApiError(401, 'INVALID_WEBHOOK_SIGNATURE', 'Cashfree webhook signature mismatch');
  }

  const event = JSON.parse(rawString);
  const eventType = event?.type;
  const orderId = event?.data?.order?.order_id;
  const orderTags = event?.data?.order?.order_tags || {};

  if (eventType === 'PAYMENT_SUCCESS_WEBHOOK' && orderId) {
    const existing = await Payment.findOne({ orderId });
    if (existing?.status === 'succeeded' && existing?.webhookProcessedAt) {
      return { received: true, type: eventType, duplicate: true };
    }

    const payment = await Payment.findOneAndUpdate(
      { orderId },
      { $set: { status: 'succeeded', gatewayStatus: 'PAID', webhookProcessedAt: new Date() } },
      { new: true },
    );
    const userId = orderTags.userId || payment?.userId;
    const tier = normalizeTier(orderTags.tier || payment?.tier);
    const billing = orderTags.billing || payment?.billing || 'monthly';
    if (userId && tier && tier !== 'free') {
      await activateSubscriptionForUser({ userId, tier, billing });
    }
  } else if (
    (eventType === 'PAYMENT_FAILED_WEBHOOK' || eventType === 'PAYMENT_USER_DROPPED_WEBHOOK') &&
    orderId
  ) {
    await Payment.findOneAndUpdate(
      { orderId, status: { $ne: 'succeeded' } },
      {
        $set: {
          status: 'failed',
          gatewayStatus: eventType === 'PAYMENT_USER_DROPPED_WEBHOOK' ? 'DROPPED' : 'FAILED',
          webhookProcessedAt: new Date(),
        },
      },
    );
  }

  return { received: true, type: eventType };
}

module.exports = {
  createPaymentIntent,
  confirmPaymentAndActivate,
  handleCashfreeWebhook,
};
