const { env } = require('../config/env');
const { asyncHandler, ApiError } = require('../middlewares/error.middleware');
const Notification = require('../models/Notification.model');
const Payment = require('../models/Payment.model');
const User = require('../models/User.model');
const stripeService = require('../services/stripe.service');

const MEMBERSHIP_PLANS = [
  {
    id: 'free',
    name: 'Free',
    tagline: 'Begin your rishta journey',
    priceMonthlyInr: 0,
    priceLabel: '₹0',
    durationLabel: 'Forever',
    accentColor: '#7A6A80',
    features: [
      'Create verified matrimonial profile',
      'Browse daily curated matches',
      'Send up to 5 interests per day',
      'Shortlist favorite profiles',
    ],
    limits: {
      dailyInterests: '5 / day',
      viewContacts: false,
      directChat: false,
      profileBoost: 'Standard',
      dedicatedAdvisor: false,
    },
  },
  {
    id: 'silver',
    name: 'Silver',
    tagline: 'Connect with serious families',
    priceMonthlyInr: 49,
    priceLabel: '₹49',
    durationLabel: 'per month',
    accentColor: '#64748B',
    features: [
      'Send up to 30 interests per day',
      'Direct chat after mutual acceptance',
      'View verified phone numbers (up to 15)',
      'Priority listing in search results',
    ],
    limits: {
      dailyInterests: '30 / day',
      viewContacts: true,
      directChat: true,
      profileBoost: '2x Boost',
      dedicatedAdvisor: false,
    },
  },
  {
    id: 'gold',
    name: 'Gold',
    tagline: 'Most loved by modern families',
    priceMonthlyInr: 99,
    priceLabel: '₹99',
    durationLabel: 'per month',
    badge: 'Most Popular',
    accentColor: '#E8A317',
    features: [
      'Unlimited interests & personalized notes',
      'Unlimited verified phone & family contacts',
      '5x weekly profile spotlight in Discover',
      'See who viewed & shortlisted your profile',
    ],
    limits: {
      dailyInterests: 'Unlimited',
      viewContacts: true,
      directChat: true,
      profileBoost: '5x Spotlight',
      dedicatedAdvisor: false,
    },
  },
  {
    id: 'premium',
    name: 'Premium',
    tagline: 'Concierge-guided matchmaking',
    priceMonthlyInr: 199,
    priceLabel: '₹199',
    durationLabel: 'per month',
    badge: 'Assisted VIP',
    accentColor: '#C2185B',
    features: [
      'Everything in Gold membership',
      'Dedicated Relationship Manager',
      'Handpicked weekly family introductions',
      'Top Gold-Verified profile badge & 10x boost',
    ],
    limits: {
      dailyInterests: 'Unlimited',
      viewContacts: true,
      directChat: true,
      profileBoost: '10x Priority',
      dedicatedAdvisor: true,
    },
  },
];

const getPlans = asyncHandler(async (_req, res) => {
  res.status(200).json({
    success: true,
    data: MEMBERSHIP_PLANS,
    meta: {
      gateway: 'stripe',
      stripeConfigured: env.hasStripe,
      publishableKey: env.STRIPE_PUBLISHABLE_KEY || null,
    },
    timestamp: new Date().toISOString(),
  });
});

const createStripePaymentIntent = asyncHandler(async (req, res) => {
  const { tier, billing = 'monthly' } = req.body;
  const plan = MEMBERSHIP_PLANS.find((p) => p.id === tier);
  if (!plan) {
    throw new ApiError(404, 'PLAN_NOT_FOUND', 'Membership plan not found');
  }

  const intentData = await stripeService.createPaymentIntent({
    user: req.user,
    plan,
    billing,
  });

  res.status(201).json({
    success: true,
    data: intentData,
    timestamp: new Date().toISOString(),
  });
});

const confirmStripePayment = asyncHandler(async (req, res) => {
  const { tier, paymentIntentId } = req.body;
  const result = await stripeService.confirmPaymentAndActivate({
    userId: req.user._id,
    tier,
    paymentIntentId,
  });

  res.status(200).json({
    success: true,
    data: result,
    message: `${tier.toUpperCase()} membership activated via Stripe`,
    timestamp: new Date().toISOString(),
  });
});

const getPaymentHistory = asyncHandler(async (req, res) => {
  const rows = await Payment.find({ userId: req.user._id, status: 'succeeded' })
    .sort({ createdAt: -1 })
    .limit(20);
  res.status(200).json({
    success: true,
    data: rows.map((p) => ({
      id: String(p._id),
      tier: p.tier,
      amountInr: p.amountInr,
      currency: p.currency,
      stripePaymentIntentId: p.stripePaymentIntentId,
      status: p.status,
      mode: p.mode,
      createdAt: p.createdAt.toISOString(),
    })),
    timestamp: new Date().toISOString(),
  });
});

const stripeWebhook = asyncHandler(async (req, res) => {
  const sig = req.headers['stripe-signature'];
  const result = await stripeService.handleStripeWebhook(req.body, sig);
  res.status(200).json(result);
});

const selectPlan = asyncHandler(async (req, res) => {
  const { tier, billing = 'monthly' } = req.body;
  const plan = MEMBERSHIP_PLANS.find((p) => p.id === tier);
  const amountInr =
    !plan || plan.priceMonthlyInr <= 0
      ? 0
      : billing === 'annual'
        ? Math.round(plan.priceMonthlyInr * 0.8) * 12
        : plan.priceMonthlyInr;

  const user = await User.findByIdAndUpdate(
    req.user._id,
    {
      $set: {
        subscriptionTier: tier,
        subscriptionActivatedAt: new Date(),
      },
    },
    { new: true },
  );

  if (amountInr > 0) {
    await Payment.create({
      userId: req.user._id,
      tier,
      amountInr,
      currency: 'inr',
      stripePaymentIntentId: `plan_${req.user._id}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      status: 'succeeded',
      mode: 'stripe_test_fallback',
    });
  }

  res.status(200).json({
    success: true,
    data: {
      currentTier: user.subscriptionTier,
      billing,
      amountInr,
      activatedAt: user.subscriptionActivatedAt.toISOString(),
      isDemoPlan: true,
    },
    message: `${tier.toUpperCase()} (${billing}) plan activated`,
    timestamp: new Date().toISOString(),
  });
});

const listNotifications = asyncHandler(async (req, res) => {
  const rows = await Notification.find({ userId: req.user._id }).sort({
    createdAt: -1,
  });
  const items = rows.map((n) => ({
    id: String(n._id),
    type: n.type,
    title: n.title,
    body: n.body,
    profileId: n.profileId ? String(n.profileId) : undefined,
    read: n.read,
    createdAt: n.createdAt.toISOString(),
  }));

  res.status(200).json({
    success: true,
    data: items,
    timestamp: new Date().toISOString(),
  });
});

const markNotificationRead = asyncHandler(async (req, res) => {
  await Notification.findOneAndUpdate(
    { _id: req.params.id, userId: req.user._id },
    { $set: { read: true } },
  );
  res.status(200).json({
    success: true,
    data: { read: true },
    timestamp: new Date().toISOString(),
  });
});

const markAllRead = asyncHandler(async (req, res) => {
  await Notification.updateMany({ userId: req.user._id }, { $set: { read: true } });
  res.status(200).json({
    success: true,
    data: { readAll: true },
    timestamp: new Date().toISOString(),
  });
});

const clearNotifications = asyncHandler(async (req, res) => {
  await Notification.deleteMany({ userId: req.user._id });
  res.status(200).json({
    success: true,
    data: { cleared: true },
    timestamp: new Date().toISOString(),
  });
});

module.exports = {
  getPlans,
  createStripePaymentIntent,
  confirmStripePayment,
  getPaymentHistory,
  stripeWebhook,
  selectPlan,
  listNotifications,
  markNotificationRead,
  markAllRead,
  clearNotifications,
};
