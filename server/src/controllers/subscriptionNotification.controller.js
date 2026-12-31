const { env } = require('../config/env');
const { asyncHandler, ApiError } = require('../middlewares/error.middleware');
const AdminConfig = require('../models/AdminConfig.model');
const Notification = require('../models/Notification.model');
const Payment = require('../models/Payment.model');
const Profile = require('../models/Profile.model');
const User = require('../models/User.model');
const cashfreeService = require('../services/cashfree.service');
const {
  PLAN_DEFINITIONS,
  activateSubscriptionForUser,
  consumeProfileBoost,
  normalizeTier,
  syncAndEvaluateSubscription,
} = require('../services/subscription.service');

const MEMBERSHIP_PLANS = PLAN_DEFINITIONS;

function rejectSameActivePlan(user, targetTier) {
  const activeTier = normalizeTier(user.subscriptionTier);
  const normalizedTarget = normalizeTier(targetTier);
  if (activeTier !== 'free' && activeTier === normalizedTarget) {
    throw new ApiError(
      409,
      'ACTIVE_MEMBERSHIP_EXISTS',
      `You already have an active ${activeTier.toUpperCase()} membership.`,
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
  if (coupon.expiresAt && new Date(coupon.expiresAt).getTime() <= Date.now()) {
    throw new ApiError(400, 'COUPON_EXPIRED', 'This coupon has expired');
  }
  if (
    typeof coupon.usageLimit === 'number' &&
    coupon.usageLimit > 0 &&
    Number(coupon.usedCount || 0) >= coupon.usageLimit
  ) {
    throw new ApiError(400, 'COUPON_LIMIT_REACHED', 'This coupon has reached its maximum usage limit');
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

const getMySubscription = asyncHandler(async (req, res) => {
  const { snapshot } = await syncAndEvaluateSubscription(req.user._id);
  res.status(200).json({
    success: true,
    data: snapshot,
    timestamp: new Date().toISOString(),
  });
});

const activateBoost = asyncHandler(async (req, res) => {
  const result = await consumeProfileBoost(req.user._id);
  res.status(200).json({
    success: true,
    data: result,
    message: 'Profile Boost activated for 30 minutes!',
    timestamp: new Date().toISOString(),
  });
});

const createCashfreeOrder = asyncHandler(async (req, res) => {
  const { tier, billing = 'monthly', couponCode } = req.body;
  const normalizedTier = normalizeTier(tier);
  rejectSameActivePlan(req.user, normalizedTier);
  const allPlans = await getDynamicPlans({ includeHidden: true });
  const plan = allPlans.find((p) => normalizeTier(p.id) === normalizedTier);
  if (!plan) {
    throw new ApiError(404, 'PLAN_NOT_FOUND', 'Membership plan not found');
  }

  let amountOverrideInr = null;
  let appliedCoupon = null;
  if (couponCode && String(couponCode).trim()) {
    const baseInr = computePlanAmountInr(plan, billing);
    appliedCoupon = await resolveCouponDiscount(couponCode, baseInr);
    amountOverrideInr = appliedCoupon.finalInr;

    const cleanCode = String(couponCode).trim().toUpperCase();
    const incRes = await AdminConfig.updateOne(
      {
        key: { $in: ['default', 'global'] },
        coupons: {
          $elemMatch: {
            code: cleanCode,
            status: 'Active',
            $or: [
              { usageLimit: null },
              { usageLimit: { $exists: false } },
              { $expr: { $lt: [{ $ifNull: ['$usedCount', 0] }, '$usageLimit'] } },
            ],
          },
        },
      },
      { $inc: { 'coupons.$.usedCount': 1 } },
    );
    if (incRes.matchedCount === 0) {
      throw new ApiError(400, 'COUPON_LIMIT_REACHED', 'This coupon is no longer available');
    }
  }

  const intentData = await cashfreeService.createPaymentIntent({
    user: req.user,
    plan,
    billing,
    amountOverrideInr,
    couponCode,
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
  const normalizedTier = normalizeTier(tier);
  const resolvedOrderId = orderId || paymentIntentId;
  if (normalizedTier === 'free' && normalizeTier(req.user.subscriptionTier) !== 'free') {
    throw new ApiError(409, 'USE_CANCELLATION_FLOW', 'Confirm membership cancellation before switching to Free.');
  }
  const result = await cashfreeService.confirmPaymentAndActivate({
    userId: req.user._id,
    tier: normalizedTier,
    orderId: resolvedOrderId,
  });

  res.status(200).json({
    success: true,
    data: result,
    message: `${normalizedTier.toUpperCase()} membership activated via Cashfree`,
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
  const normalizedTier = normalizeTier(tier);
  const currentTier = normalizeTier(req.user.subscriptionTier);
  if (normalizedTier === 'free') {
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
      {
        $set: {
          subscriptionTier: 'free',
          subscriptionStatus: 'cancelled',
          subscriptionCanceledAt: canceledAt,
        },
        $unset: { subscriptionExpiresAt: 1 },
      },
      { new: true },
    );
    await Profile.updateOne({ userId: req.user._id }, { $set: { subscriptionTier: 'free' } });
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
  rejectSameActivePlan(req.user, normalizedTier);
  const allPlans = await getDynamicPlans({ includeHidden: true });
  const plan = allPlans.find((p) => normalizeTier(p.id) === normalizedTier);
  if (!plan) {
    throw new ApiError(404, 'PLAN_NOT_FOUND', 'Membership plan not found');
  }
  const amountInr = computePlanAmountInr(plan, billing);

  const { snapshot } = await activateSubscriptionForUser({
    userId: req.user._id,
    tier: normalizedTier,
    billing,
  });

  if (amountInr > 0) {
    await Payment.create({
      userId: req.user._id,
      tier: normalizedTier,
      billing,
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
      currentTier: snapshot.tier,
      billing,
      amountInr,
      activatedAt: snapshot.activatedAt,
      expiresAt: snapshot.expiresAt,
      subscription: snapshot,
      isDemoPlan: true,
    },
    message: `${normalizedTier.toUpperCase()} (${billing}) plan activated`,
    timestamp: new Date().toISOString(),
  });
});

const cancelSubscription = asyncHandler(async (req, res) => {
  const tier = normalizeTier(req.user.subscriptionTier);
  if (tier === 'free') {
    throw new ApiError(409, 'NO_ACTIVE_MEMBERSHIP', 'There is no paid membership to cancel.');
  }

  const canceledAt = new Date();
  const user = await User.findByIdAndUpdate(
    req.user._id,
    {
      $set: {
        subscriptionTier: 'free',
        subscriptionStatus: 'cancelled',
        subscriptionCanceledAt: canceledAt,
      },
      $unset: { subscriptionExpiresAt: 1 },
    },
    { new: true },
  );
  await Profile.updateOne({ userId: req.user._id }, { $set: { subscriptionTier: 'free' } });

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

const registerFcmToken = asyncHandler(async (req, res) => {
  const token = String(req.body?.token || '').trim();
  const platform = ['web', 'android', 'ios'].includes(req.body?.platform)
    ? req.body.platform
    : 'web';
  const deviceId = String(req.body?.deviceId || '').trim().slice(0, 128);

  if (!token || token.length < 16 || token.length > 4096) {
    throw new ApiError(400, 'INVALID_FCM_TOKEN', 'Valid FCM registration token is required');
  }

  // Ensure token is not attached to another user account on this device
  await User.updateMany(
    { _id: { $ne: req.user._id }, 'fcmTokens.token': token },
    { $pull: { fcmTokens: { token } } },
  );

  const now = new Date();
  const user = await User.findById(req.user._id).select('fcmTokens');
  if (!user) throw new ApiError(404, 'USER_NOT_FOUND', 'User not found');

  const existing = (user.fcmTokens || []).find((entry) => entry.token === token);
  if (existing) {
    existing.platform = platform;
    if (deviceId) existing.deviceId = deviceId;
    existing.updatedAt = now;
  } else {
    // Keep up to 15 most recent devices per user
    if (user.fcmTokens.length >= 15) {
      user.fcmTokens.sort((a, b) => new Date(a.updatedAt) - new Date(b.updatedAt));
      user.fcmTokens.shift();
    }
    user.fcmTokens.push({
      token,
      platform,
      deviceId,
      createdAt: now,
      updatedAt: now,
    });
  }

  await user.save();

  res.status(200).json({
    success: true,
    data: {
      registered: true,
      deviceCount: user.fcmTokens.length,
      platform,
    },
    timestamp: new Date().toISOString(),
  });
});

const removeFcmToken = asyncHandler(async (req, res) => {
  const token = String(req.body?.token || req.query?.token || '').trim();
  const deviceId = String(req.body?.deviceId || req.query?.deviceId || '').trim();

  if (!token && !deviceId) {
    throw new ApiError(400, 'MISSING_TOKEN_IDENTIFIER', 'token or deviceId is required');
  }

  const pullQuery = token ? { token } : { deviceId };
  await User.updateOne(
    { _id: req.user._id },
    { $pull: { fcmTokens: pullQuery } },
  );

  res.status(200).json({
    success: true,
    data: { removed: true },
    timestamp: new Date().toISOString(),
  });
});

const getNotificationPreferences = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select('notificationPrefs');
  res.status(200).json({
    success: true,
    data: user?.notificationPrefs || {
      pushEnabled: true,
      newInterests: true,
      superLikes: true,
      acceptedInterests: true,
      messages: true,
      profileViews: true,
      subscriptionExpiry: true,
    },
    timestamp: new Date().toISOString(),
  });
});

const updateNotificationPreferences = asyncHandler(async (req, res) => {
  const allowedKeys = [
    'pushEnabled',
    'newInterests',
    'superLikes',
    'acceptedInterests',
    'messages',
    'profileViews',
    'subscriptionExpiry',
  ];
  const updates = {};
  for (const key of allowedKeys) {
    if (typeof req.body?.[key] === 'boolean') {
      updates[`notificationPrefs.${key}`] = req.body[key];
    }
  }
  if (Object.keys(updates).length === 0) {
    throw new ApiError(400, 'NO_UPDATES', 'Provide at least one boolean notification preference');
  }
  const user = await User.findByIdAndUpdate(
    req.user._id,
    { $set: updates },
    { new: true },
  ).select('notificationPrefs');

  res.status(200).json({
    success: true,
    data: user?.notificationPrefs || {},
    timestamp: new Date().toISOString(),
  });
});

module.exports = {
  MEMBERSHIP_PLANS,
  getPlans,
  getMySubscription,
  activateBoost,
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
  registerFcmToken,
  removeFcmToken,
  getNotificationPreferences,
  updateNotificationPreferences,
};
