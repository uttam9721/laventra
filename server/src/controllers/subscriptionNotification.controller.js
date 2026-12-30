const { env } = require('../config/env');
const { asyncHandler, ApiError } = require('../middlewares/error.middleware');
const AdminConfig = require('../models/AdminConfig.model');
const Notification = require('../models/Notification.model');
const Payment = require('../models/Payment.model');
const Profile = require('../models/Profile.model');
const User = require('../models/User.model');
const cashfreeService = require('../services/cashfree.service');

const MEMBERSHIP_PLANS = [
  {
    id: 'free',
    name: 'Free',
    tagline: 'Begin your rishta journey',
    priceWeeklyInr: 0,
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
    priceWeeklyInr: 19,
    priceMonthlyInr: 49,
    priceLabel: '₹49',
    durationLabel: 'per month',
    accentColor: '#64748B',
    features: [
      'Send up to 30 interests per day',
      'Direct chat & Super Chat after mutual acceptance',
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
    priceWeeklyInr: 35,
    priceMonthlyInr: 99,
    priceLabel: '₹99',
    durationLabel: 'per month',
    badge: 'Most Popular',
    accentColor: '#E8A317',
    features: [
      'Unlimited interests & personalized notes',
      'Unlimited Chat & Super Chat after matching',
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
    priceWeeklyInr: 69,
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

function rejectSecondActivePlan(user) {
  const activeTier = String(user.subscriptionTier || 'free').toLowerCase();
  if (activeTier !== 'free') {
    throw new ApiError(
      409,
      'ACTIVE_MEMBERSHIP_EXISTS',
      'Only one paid membership can be active. Cancel your current plan before purchasing another.',
      undefined,
      { activeTier },
    );
  }
}

function parseInrPrice(raw, fallback = 0) {
  if (typeof raw === 'number' && Number.isFinite(raw)) return Math.max(0, Math.round(raw));
  const digits = String(raw || '').replace(/[^0-9]/g, '');
  if (!digits) return fallback;
  return Math.max(0, Number(digits));
}

async function getDynamicPlans({ includeHidden = false } = {}) {
  const cfg = await AdminConfig.findOne({ key: 'default' }).lean();
  const rawPlans = Array.isArray(cfg?.plans) && cfg.plans.length ? cfg.plans : null;
  if (!rawPlans) {
    return includeHidden ? MEMBERSHIP_PLANS : MEMBERSHIP_PLANS.filter((p) => !p.hidden);
  }
  const mapped = rawPlans.map((p) => {
    const base = MEMBERSHIP_PLANS.find((m) => m.id === p.id) || {};
    const monthly = parseInrPrice(p.price ?? p.priceMonthlyInr, base.priceMonthlyInr ?? 0);
    const weekly = parseInrPrice(
      p.weeklyPrice ?? p.priceWeeklyInr,
      monthly > 0 ? Math.max(1, Math.round(monthly * 0.35)) : 0,
    );
    return {
      id: p.id,
      name: p.name || base.name || 'Plan',
      tagline: p.tagline ?? base.tagline ?? '',
      priceWeeklyInr: weekly,
      priceMonthlyInr: monthly,
      priceLabel: p.price || (monthly > 0 ? `₹${monthly}` : '₹0'),
      durationLabel: p.durationLabel || base.durationLabel || 'per month',
      badge: p.badge ?? base.badge ?? '',
      accentColor: base.accentColor || '#C2185B',
      hidden: Boolean(p.hidden),
      features: Array.isArray(p.features) && p.features.length ? p.features : base.features || [],
      limits: base.limits || {
        dailyInterests: monthly > 0 ? 'Unlimited' : 5,
        viewContacts: monthly > 0,
        directChat: monthly > 0,
        profileBoost: monthly > 0 ? 'Priority' : 'Standard',
      },
    };
  });
  return includeHidden ? mapped : mapped.filter((p) => !p.hidden);
}

const getPlans = asyncHandler(async (_req, res) => {
  const plans = await getDynamicPlans({ includeHidden: false });
  res.status(200).json({
    success: true,
    data: plans,
    meta: {
      gateway: 'cashfree',
      cashfreeConfigured: env.hasCashfree,
      cashfreeEnv: env.CASHFREE_ENV,
      appId: env.CASHFREE_APP_ID || null,
    },
    timestamp: new Date().toISOString(),
  });
});

function computePlanAmountInr(plan, billing = 'monthly') {
  if (!plan || plan.priceMonthlyInr <= 0) return 0;
  if (billing === 'weekly') {
    return plan.priceWeeklyInr ?? Math.max(1, Math.round(plan.priceMonthlyInr * 0.35));
  }
  if (billing === 'annual') {
    return Math.round(plan.priceMonthlyInr * 0.8) * 12;
  }
  return plan.priceMonthlyInr;
}

async function resolveCouponDiscount(code, baseAmountInr) {
  const cleanCode = String(code || '').trim().toUpperCase();
  if (!cleanCode) return null;
  const cfg = (await AdminConfig.findOne({ key: 'default' }).lean()) || (await AdminConfig.findOne({ key: 'global' }).lean());
  const coupon = (cfg?.coupons || []).find(
    (c) => String(c.code || '').trim().toUpperCase() === cleanCode,
  );
  if (!coupon) {
    throw new ApiError(404, 'COUPON_NOT_FOUND', 'Invalid coupon code');
  }
  if (coupon.status !== 'Active') {
    throw new ApiError(400, 'COUPON_INACTIVE', 'This coupon is currently inactive');
  }

  const discStr = String(coupon.discount || '').trim();
  const pctMatch = discStr.match(/(\d+(?:\.\d+)?)\s*%/);
  const flatMatch = discStr.match(/(\d+(?:\.\d+)?)/);
  let discountType = 'percent';
  let discountValue = 0;
  let discountInr = 0;

  if (pctMatch) {
    discountType = 'percent';
    discountValue = Math.min(95, Math.max(1, Number(pctMatch[1])));
    discountInr = Math.round((baseAmountInr * discountValue) / 100);
  } else if (flatMatch) {
    discountType = 'flat';
    discountValue = Math.max(1, Number(flatMatch[1]));
    discountInr = Math.min(Math.max(0, baseAmountInr - 1), Math.round(discountValue));
  }

  const finalInr = baseAmountInr <= 0 ? 0 : Math.max(1, baseAmountInr - discountInr);
  return {
    code: cleanCode,
    discount: coupon.discount,
    discountType,
    discountValue,
    expires: coupon.expires,
    originalInr: baseAmountInr,
    discountInr,
    finalInr,
  };
}

const validateCoupon = asyncHandler(async (req, res) => {
  const { code, tier = 'gold', billing = 'monthly' } = req.body;
  const allPlans = await getDynamicPlans({ includeHidden: true });
  const plan = allPlans.find((p) => p.id === tier) || allPlans[0] || MEMBERSHIP_PLANS[2];
  const baseInr = computePlanAmountInr(plan, billing);
  const resolved = await resolveCouponDiscount(code, baseInr);

  res.status(200).json({
    success: true,
    data: resolved,
    message: `Coupon ${resolved.code} applied (${resolved.discount})`,
    timestamp: new Date().toISOString(),
  });
});

const createCashfreeOrder = asyncHandler(async (req, res) => {
  const { tier, billing = 'monthly', couponCode } = req.body;
  rejectSecondActivePlan(req.user);
  const allPlans = await getDynamicPlans({ includeHidden: true });
  const plan = allPlans.find((p) => p.id === tier);
  if (!plan) {
    throw new ApiError(404, 'PLAN_NOT_FOUND', 'Membership plan not found');
  }

  let amountOverrideInr = null;
  let appliedCoupon = null;
  if (couponCode && String(couponCode).trim()) {
    const baseInr = computePlanAmountInr(plan, billing);
    appliedCoupon = await resolveCouponDiscount(couponCode, baseInr);
    amountOverrideInr = appliedCoupon.finalInr;
  }

  const intentData = await cashfreeService.createPaymentIntent({
    user: req.user,
    plan,
    billing,
    amountOverrideInr,
  });

  res.status(201).json({
    success: true,
    data: {
      ...intentData,
      ...(appliedCoupon ? { coupon: appliedCoupon } : {}),
    },
    timestamp: new Date().toISOString(),
  });
});

const confirmCashfreePayment = asyncHandler(async (req, res) => {
  const { tier, paymentIntentId, orderId } = req.body;
  const resolvedOrderId = orderId || paymentIntentId;
  if (tier === 'free' && String(req.user.subscriptionTier || 'free').toLowerCase() !== 'free') {
    throw new ApiError(409, 'USE_CANCELLATION_FLOW', 'Confirm membership cancellation before switching to Free.');
  }
  const activeTier = String(req.user.subscriptionTier || 'free').toLowerCase();
  if (activeTier !== 'free') {
    const confirmedPayment = await Payment.findOne({
      userId: req.user._id,
      tier,
      orderId: resolvedOrderId,
      status: { $in: ['succeeded', 'processing'] },
    }).select('_id');
    if (!(activeTier === tier && confirmedPayment)) rejectSecondActivePlan(req.user);
  }
  const result = await cashfreeService.confirmPaymentAndActivate({
    userId: req.user._id,
    tier,
    orderId: resolvedOrderId,
  });

  res.status(200).json({
    success: true,
    data: result,
    message: `${tier.toUpperCase()} membership activated via Cashfree`,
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
      orderId: p.orderId,
      paymentIntentId: p.orderId,
      status: p.status,
      mode: p.mode,
      createdAt: p.createdAt.toISOString(),
    })),
    timestamp: new Date().toISOString(),
  });
});

const cashfreeWebhook = asyncHandler(async (req, res) => {
  const sig = req.headers['x-webhook-signature'];
  const timestamp = req.headers['x-webhook-timestamp'];
  const result = await cashfreeService.handleCashfreeWebhook(req.body, sig, timestamp);
  res.status(200).json(result);
});

const selectPlan = asyncHandler(async (req, res) => {
  const { tier, billing = 'monthly' } = req.body;
  const currentTier = String(req.user.subscriptionTier || 'free').toLowerCase();
  if (tier === 'free') {
    if (currentTier === 'free') {
      return res.status(200).json({
        success: true,
        data: { currentTier: 'free' },
        message: 'Free plan is already active.',
        timestamp: new Date().toISOString(),
      });
    }

    const canceledAt = new Date();
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $set: { subscriptionTier: 'free', subscriptionCanceledAt: canceledAt } },
      { new: true },
    );
    return res.status(200).json({
      success: true,
      data: {
        currentTier: user.subscriptionTier,
        canceledTier: currentTier,
        canceledAt: canceledAt.toISOString(),
        accessEndsImmediately: true,
        refundIssued: false,
      },
      message: `${currentTier.toUpperCase()} membership cancelled. Your plan is now Free.`,
      timestamp: new Date().toISOString(),
    });
  }
  rejectSecondActivePlan(req.user);
  const allPlans = await getDynamicPlans({ includeHidden: true });
  const plan = allPlans.find((p) => p.id === tier);
  if (!plan) {
    throw new ApiError(404, 'PLAN_NOT_FOUND', 'Membership plan not found');
  }
  const amountInr =
    plan.priceMonthlyInr <= 0
      ? 0
      : billing === 'weekly'
        ? (plan.priceWeeklyInr ?? Math.max(1, Math.round(plan.priceMonthlyInr * 0.35)))
        : billing === 'annual'
          ? Math.round(plan.priceMonthlyInr * 0.8) * 12
          : plan.priceMonthlyInr;

  const user = await User.findOneAndUpdate(
    { _id: req.user._id, subscriptionTier: 'free' },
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
    const latestUser = await User.findById(req.user._id).select('subscriptionTier');
    if (latestUser) rejectSecondActivePlan(latestUser);
    throw new ApiError(409, 'PLAN_SELECTION_CONFLICT', 'Your membership changed. Refresh and try again.');
  }

  if (amountInr > 0) {
    await Payment.create({
      userId: req.user._id,
      tier,
      amountInr,
      currency: 'INR',
      orderId: `plan_${req.user._id}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      status: 'succeeded',
      mode: 'cashfree_test_fallback',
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

const cancelSubscription = asyncHandler(async (req, res) => {
  const tier = String(req.user.subscriptionTier || 'free').toLowerCase();
  if (tier === 'free') {
    throw new ApiError(409, 'NO_ACTIVE_MEMBERSHIP', 'There is no paid membership to cancel.');
  }

  const canceledAt = new Date();
  const user = await User.findByIdAndUpdate(
    req.user._id,
    {
      $set: { subscriptionTier: 'free', subscriptionCanceledAt: canceledAt },
    },
    { new: true },
  );

  res.status(200).json({
    success: true,
    data: {
      currentTier: user.subscriptionTier,
      canceledTier: tier,
      canceledAt: canceledAt.toISOString(),
      accessEndsImmediately: true,
      refundIssued: false,
    },
    message: `${tier.toUpperCase()} membership cancelled. Your plan is now Free.`,
    timestamp: new Date().toISOString(),
  });
});

const listNotifications = asyncHandler(async (req, res) => {
  const rows = await Notification.find({ userId: req.user._id }).sort({
    createdAt: -1,
  });
  const profileIds = rows.map((r) => r.profileId).filter(Boolean);
  const demoIds = profileIds.length
    ? new Set(
        (
          await Profile.find({ _id: { $in: profileIds }, isDemoSeed: true }).select('_id').lean()
        ).map((d) => String(d._id)),
      )
    : new Set();

  const items = rows
    .filter((n) => !n.profileId || !demoIds.has(String(n.profileId)))
    .map((n) => ({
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
  MEMBERSHIP_PLANS,
  getPlans,
  validateCoupon,
  createCashfreeOrder,
  confirmCashfreePayment,
  getPaymentHistory,
  cashfreeWebhook,
  selectPlan,
  cancelSubscription,
  listNotifications,
  markNotificationRead,
  markAllRead,
  clearNotifications,
};
