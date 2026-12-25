const Stripe = require('stripe');
const { env } = require('../config/env');
const { logger } = require('../config/logger');
const { ApiError } = require('../middlewares/error.middleware');
const Payment = require('../models/Payment.model');
const User = require('../models/User.model');

let stripeClient = null;

function getStripe() {
  if (!stripeClient && env.hasStripe) {
    stripeClient = new Stripe(env.STRIPE_SECRET_KEY);
  }
  return stripeClient;
}

/**
 * Creates a Stripe PaymentIntent (+ Customer & EphemeralKey for Stripe PaymentSheet).
 * Falls back cleanly to a local test PaymentIntent in development when STRIPE_SECRET_KEY is empty.
 */
async function createPaymentIntent({ user, plan, billing = 'monthly', amountOverrideInr = null }) {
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
    return {
      mode: 'free_tier',
      tier: plan.id,
      billing,
      amountInr: 0,
      currency: 'inr',
      paymentIntentId: `free_${user._id}_${Date.now()}`,
      clientSecret: null,
      ephemeralKey: null,
      customerId: null,
      publishableKey: env.STRIPE_PUBLISHABLE_KEY || null,
    };
  }

  const amountPaise = Math.round(effectiveAmountInr * 100);
  const stripe = getStripe();

  if (stripe) {
    const customer = await stripe.customers.create({
      phone: user.e164Phone,
      metadata: { userId: String(user._id) },
    });

    const ephemeralKey = await stripe.ephemeralKeys.create(
      { customer: customer.id },
      { apiVersion: '2025-01-27.acacia' },
    );

    const paymentIntent = await stripe.paymentIntents.create({
      amount: amountPaise,
      currency: 'inr',
      customer: customer.id,
      automatic_payment_methods: { enabled: true },
      description: `Laventra ${plan.name} Membership (${billing === 'annual' ? '1 Year · 20% Off' : '1 Month'})`,
      metadata: {
        userId: String(user._id),
        tier: plan.id,
        billing,
      },
    });

    await Payment.create({
      userId: user._id,
      tier: plan.id,
      amountInr: effectiveAmountInr,
      currency: 'inr',
      stripePaymentIntentId: paymentIntent.id,
      stripeCustomerId: customer.id,
      status: 'requires_payment_method',
      mode: 'stripe_live',
    });

    logger.info('Stripe PaymentIntent created', {
      paymentIntentId: paymentIntent.id,
      tier: plan.id,
      billing,
      amountInr: effectiveAmountInr,
      userId: String(user._id),
    });

    return {
      mode: 'stripe_live',
      tier: plan.id,
      billing,
      amountInr: effectiveAmountInr,
      currency: 'inr',
      paymentIntentId: paymentIntent.id,
      clientSecret: paymentIntent.client_secret,
      ephemeralKey: ephemeralKey.secret,
      customerId: customer.id,
      publishableKey: env.STRIPE_PUBLISHABLE_KEY || null,
    };
  }

  if (!env.STRIPE_TEST_FALLBACK || env.NODE_ENV === 'production') {
    throw new ApiError(
      503,
      'STRIPE_NOT_CONFIGURED',
      'Stripe API keys are not configured on the server.',
    );
  }

  const testIntentId = `pi_test_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const testSecret = `${testIntentId}_secret_dev_test`;

  await Payment.create({
    userId: user._id,
    tier: plan.id,
    amountInr: effectiveAmountInr,
    currency: 'inr',
    stripePaymentIntentId: testIntentId,
    status: 'requires_payment_method',
    mode: 'stripe_test_fallback',
  });

  logger.warn('Stripe keys not set — using local Stripe test fallback intent', {
    paymentIntentId: testIntentId,
    tier: plan.id,
    billing,
  });

  return {
    mode: 'stripe_test_fallback',
    tier: plan.id,
    billing,
    amountInr: effectiveAmountInr,
    currency: 'inr',
    paymentIntentId: testIntentId,
    clientSecret: testSecret,
    ephemeralKey: null,
    customerId: null,
    publishableKey: env.STRIPE_PUBLISHABLE_KEY || null,
    demoHint: 'Stripe test fallback mode (add STRIPE_SECRET_KEY in server/.env for live Stripe)',
  };
}

/**
 * Verifies a Stripe PaymentIntent and activates the user's membership tier in MongoDB.
 */
async function confirmPaymentAndActivate({ userId, tier, paymentIntentId }) {
  if (tier === 'free') {
    const user = await User.findByIdAndUpdate(
      userId,
      { $set: { subscriptionTier: 'free', subscriptionActivatedAt: new Date() } },
      { new: true },
    );
    return {
      currentTier: user.subscriptionTier,
      activatedAt: user.subscriptionActivatedAt.toISOString(),
      paymentStatus: 'succeeded',
      isDemoPlan: true,
    };
  }

  const payment = await Payment.findOne({
    stripePaymentIntentId: paymentIntentId,
    userId,
  });
  if (!payment) {
    throw new ApiError(404, 'PAYMENT_NOT_FOUND', 'PaymentIntent record not found');
  }

  const stripe = getStripe();
  if (stripe && payment.mode === 'stripe_live') {
    const intent = await stripe.paymentIntents.retrieve(paymentIntentId);
    if (intent.status !== 'succeeded' && intent.status !== 'processing') {
      throw new ApiError(
        400,
        'PAYMENT_NOT_COMPLETED',
        `Stripe payment status is ${intent.status}. Complete payment first.`,
      );
    }
    payment.status = intent.status === 'succeeded' ? 'succeeded' : 'processing';
  } else {
    payment.status = 'succeeded';
  }

  await payment.save();

  let user = await User.findOneAndUpdate(
    { _id: userId, subscriptionTier: 'free' },
    {
      $set: {
        subscriptionTier: tier,
        subscriptionActivatedAt: new Date(),
      },
      $unset: { subscriptionCanceledAt: 1 },
    },
    { new: true },
  );

  if (!user) {
    user = await User.findById(userId);
    if (!user || String(user.subscriptionTier || 'free').toLowerCase() !== tier) {
      throw new ApiError(
        409,
        'ACTIVE_MEMBERSHIP_EXISTS',
        'Another paid membership became active. Contact support to review this payment.',
      );
    }
  }

  return {
    currentTier: user.subscriptionTier,
    activatedAt: user.subscriptionActivatedAt.toISOString(),
    paymentIntentId: payment.stripePaymentIntentId,
    paymentStatus: payment.status,
    mode: payment.mode,
    isDemoPlan: payment.mode !== 'stripe_live',
  };
}

async function handleStripeWebhook(rawBody, signature) {
  const stripe = getStripe();
  if (!stripe || !env.STRIPE_WEBHOOK_SECRET) {
    throw new ApiError(400, 'WEBHOOK_NOT_CONFIGURED', 'Stripe webhook secret not configured');
  }

  const event = stripe.webhooks.constructEvent(
    rawBody,
    signature,
    env.STRIPE_WEBHOOK_SECRET,
  );

  if (event.type === 'payment_intent.succeeded') {
    const pi = event.data.object;
    const { userId, tier } = pi.metadata || {};
    await Payment.findOneAndUpdate(
      { stripePaymentIntentId: pi.id },
      { $set: { status: 'succeeded' } },
    );
    if (userId && tier) {
      await User.findOneAndUpdate(
        { _id: userId, subscriptionTier: 'free' },
        {
          $set: { subscriptionTier: tier, subscriptionActivatedAt: new Date() },
          $unset: { subscriptionCanceledAt: 1 },
        },
      );
    }
  } else if (event.type === 'payment_intent.payment_failed') {
    const pi = event.data.object;
    await Payment.findOneAndUpdate(
      { stripePaymentIntentId: pi.id },
      { $set: { status: 'failed' } },
    );
  }

  return { received: true, type: event.type };
}

module.exports = {
  createPaymentIntent,
  confirmPaymentAndActivate,
  handleStripeWebhook,
};
