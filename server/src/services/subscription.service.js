const { ApiError } = require('../middlewares/error.middleware');
const Profile = require('../models/Profile.model');
const User = require('../models/User.model');

const TIER_RANK = {
  free: 0,
  basic: 1,
  gold: 2,
  premium: 3,
};

function normalizeTier(raw) {
  const t = String(raw || 'free').trim().toLowerCase();
  if (t === 'silver') return 'basic';
  if (t === 'platinum') return 'premium';
  if (Object.prototype.hasOwnProperty.call(TIER_RANK, t)) return t;
  return 'free';
}

const PLAN_DEFINITIONS = [
  {
    id: 'free',
    name: 'Free',
    tagline: 'Start your dating journey',
    priceWeeklyInr: 0,
    priceMonthlyInr: 0,
    priceLabel: '₹0',
    durationLabel: 'Forever',
    accentColor: '#7A6A80',
    recommended: false,
    features: [
      'Basic profile creation and editing',
      'Maximum 20 Likes per day',
      'Basic search filters',
      'Chat only after a successful match',
    ],
    limits: {
      dailyLikes: 20,
      dailyLikesLabel: '20 / day',
      monthlySuperLikes: 0,
      monthlyBoosts: 0,
      filterLevel: 'free',
      canRewind: false,
      canSeeVisitors: false,
      canSeeWhoLikedMe: false,
      canSendSuperLikeMessage: false,
      hasAdvancedInsights: false,
      adFree: false,
      priorityVisibility: 'Standard',
      priorityWeight: 0,
    },
  },
  {
    id: 'basic',
    name: 'Basic',
    tagline: 'More matches, zero limits on likes',
    priceWeeklyInr: 19,
    priceMonthlyInr: 49,
    priceLabel: '₹49',
    durationLabel: 'per month',
    accentColor: '#64748B',
    recommended: false,
    features: [
      'Unlimited Likes',
      'Unlimited Rewind',
      '5 Super Likes per subscription month',
      'Advanced search filters',
      'See profile visitors',
      'Ad-free experience',
    ],
    limits: {
      dailyLikes: null,
      dailyLikesLabel: 'Unlimited',
      monthlySuperLikes: 5,
      monthlyBoosts: 0,
      filterLevel: 'basic',
      canRewind: true,
      canSeeVisitors: true,
      canSeeWhoLikedMe: false,
      canSendSuperLikeMessage: false,
      hasAdvancedInsights: false,
      adFree: true,
      priorityVisibility: 'Standard',
      priorityWeight: 1,
    },
  },
  {
    id: 'gold',
    name: 'Gold',
    tagline: 'Everything in Basic + see who likes you',
    priceWeeklyInr: 35,
    priceMonthlyInr: 99,
    priceLabel: '₹99',
    durationLabel: 'per month',
    badge: 'Recommended',
    recommended: true,
    accentColor: '#E8A317',
    features: [
      'Everything included in Basic',
      'See Who Likes You',
      '20 Super Likes per subscription month',
      '1 Profile Boost per subscription month',
      'Priority Profile Visibility',
      'Advanced location & distance filters',
    ],
    limits: {
      dailyLikes: null,
      dailyLikesLabel: 'Unlimited',
      monthlySuperLikes: 20,
      monthlyBoosts: 1,
      filterLevel: 'gold',
      canRewind: true,
      canSeeVisitors: true,
      canSeeWhoLikedMe: true,
      canSendSuperLikeMessage: false,
      hasAdvancedInsights: false,
      adFree: true,
      priorityVisibility: 'Priority',
      priorityWeight: 2,
    },
  },
  {
    id: 'premium',
    name: 'Premium',
    tagline: 'Maximum visibility & deep insights',
    priceWeeklyInr: 55,
    priceMonthlyInr: 149,
    priceLabel: '₹149',
    durationLabel: 'per month',
    badge: 'Best Value',
    recommended: false,
    accentColor: '#C2185B',
    features: [
      'Everything included in Gold',
      '50 Super Likes per subscription month',
      '3 Profile Boosts per subscription month',
      'Highest Priority Profile Visibility',
      'Send a message with Super Like',
      'Advanced Profile Insights',
      'Premium Support',
    ],
    limits: {
      dailyLikes: null,
      dailyLikesLabel: 'Unlimited',
      monthlySuperLikes: 50,
      monthlyBoosts: 3,
      filterLevel: 'premium',
      canRewind: true,
      canSeeVisitors: true,
      canSeeWhoLikedMe: true,
      canSendSuperLikeMessage: true,
      hasAdvancedInsights: true,
      adFree: true,
      priorityVisibility: 'Highest Priority',
      priorityWeight: 3,
    },
  },
];

function getPlanDefinition(tier) {
  const normalized = normalizeTier(tier);
  return PLAN_DEFINITIONS.find((p) => p.id === normalized) || PLAN_DEFINITIONS[0];
}

function getNextUtcMidnight(from = new Date()) {
  const d = new Date(from);
  d.setUTCHours(24, 0, 0, 0);
  return d;
}

function addBillingDuration(from, billing = 'monthly') {
  const d = new Date(from);
  const days = billing === 'weekly' ? 7 : billing === 'annual' ? 365 : 30;
  d.setUTCDate(d.getUTCDate() + days);
  return d;
}

function formatSubscriptionSnapshot(user) {
  const tier = normalizeTier(user?.subscriptionTier);
  const plan = getPlanDefinition(tier);
  const usage = user?.subscriptionUsage || {};
  const dailyLikesUsed = Number(usage.dailyLikesCount || 0);
  const superLikesUsed = Number(usage.superLikesUsed || 0);
  const boostsUsed = Number(usage.boostsUsed || 0);

  const dailyLikesAllowed = plan.limits.dailyLikes;
  const superLikesAllowed = plan.limits.monthlySuperLikes;
  const boostsAllowed = plan.limits.monthlyBoosts;

  return {
    tier,
    planName: plan.name,
    status: user?.subscriptionStatus || (tier === 'free' ? 'free' : 'active'),
    billing: user?.subscriptionBilling || 'monthly',
    activatedAt: user?.subscriptionActivatedAt ? user.subscriptionActivatedAt.toISOString() : null,
    expiresAt: user?.subscriptionExpiresAt ? user.subscriptionExpiresAt.toISOString() : null,
    canceledAt: user?.subscriptionCanceledAt ? user.subscriptionCanceledAt.toISOString() : null,
    cycleStartAt: usage.cycleStartAt ? new Date(usage.cycleStartAt).toISOString() : null,
    cycleEndAt: usage.cycleEndAt ? new Date(usage.cycleEndAt).toISOString() : null,
    limits: plan.limits,
    features: {
      unlimitedLikes: dailyLikesAllowed === null,
      unlimitedRewind: plan.limits.canRewind,
      advancedFilters: TIER_RANK[tier] >= TIER_RANK.basic,
      goldFilters: TIER_RANK[tier] >= TIER_RANK.gold,
      premiumFilters: TIER_RANK[tier] >= TIER_RANK.premium,
      seeVisitors: plan.limits.canSeeVisitors,
      seeWhoLikesYou: plan.limits.canSeeWhoLikedMe,
      superLikeMessage: plan.limits.canSendSuperLikeMessage,
      advancedInsights: plan.limits.hasAdvancedInsights,
      adFree: plan.limits.adFree,
      priorityVisibility: plan.limits.priorityVisibility,
    },
    usage: {
      dailyLikes: {
        allowed: dailyLikesAllowed,
        used: dailyLikesUsed,
        remaining: dailyLikesAllowed === null ? null : Math.max(0, dailyLikesAllowed - dailyLikesUsed),
        resetsAt: usage.dailyLikesResetAt ? new Date(usage.dailyLikesResetAt).toISOString() : null,
      },
      superLikes: {
        allowed: superLikesAllowed,
        used: superLikesUsed,
        remaining: Math.max(0, superLikesAllowed - superLikesUsed),
      },
      boosts: {
        allowed: boostsAllowed,
        used: boostsUsed,
        remaining: Math.max(0, boostsAllowed - boostsUsed),
      },
    },
  };
}

/**
 * Evaluates subscription expiry, daily Like reset, and billing-cycle usage reset.
 * Always fetches fresh state from MongoDB so frontend tampering cannot bypass limits.
 */
async function syncAndEvaluateSubscription(userId) {
  let user = await User.findById(userId);
  if (!user) {
    throw new ApiError(401, 'USER_NOT_FOUND', 'Authenticated user not found');
  }

  const now = new Date();
  const normalizedTier = normalizeTier(user.subscriptionTier);
  const updates = {};

  if (user.subscriptionTier !== normalizedTier) {
    updates.subscriptionTier = normalizedTier;
  }

  // Check subscription expiry
  if (
    normalizedTier !== 'free' &&
    user.subscriptionExpiresAt &&
    new Date(user.subscriptionExpiresAt).getTime() <= now.getTime()
  ) {
    updates.subscriptionTier = 'free';
    updates.subscriptionStatus = 'expired';
    await Profile.updateOne({ userId: user._id }, { $set: { subscriptionTier: 'free' } });
  } else if (normalizedTier !== 'free' && user.subscriptionStatus !== 'active') {
    updates.subscriptionStatus = 'active';
  } else if (normalizedTier === 'free' && !['free', 'expired', 'cancelled'].includes(user.subscriptionStatus)) {
    updates.subscriptionStatus = 'free';
  }

  const usage = user.subscriptionUsage || {};

  // Daily Likes reset at UTC midnight
  if (!usage.dailyLikesResetAt || new Date(usage.dailyLikesResetAt).getTime() <= now.getTime()) {
    updates['subscriptionUsage.dailyLikesCount'] = 0;
    updates['subscriptionUsage.dailyLikesResetAt'] = getNextUtcMidnight(now);
  }

  // Monthly usage reset based on actual subscription billing cycle
  const cycleStart = usage.cycleStartAt ? new Date(usage.cycleStartAt) : now;
  const cycleEnd = usage.cycleEndAt
    ? new Date(usage.cycleEndAt)
    : addBillingDuration(cycleStart, 'monthly');

  if (!usage.cycleStartAt || !usage.cycleEndAt) {
    updates['subscriptionUsage.cycleStartAt'] = cycleStart;
    updates['subscriptionUsage.cycleEndAt'] = cycleEnd;
  } else if (cycleEnd.getTime() <= now.getTime()) {
    updates['subscriptionUsage.cycleStartAt'] = now;
    updates['subscriptionUsage.cycleEndAt'] = addBillingDuration(now, 'monthly');
    updates['subscriptionUsage.superLikesUsed'] = 0;
    updates['subscriptionUsage.boostsUsed'] = 0;
  }

  if (Object.keys(updates).length > 0) {
    user = await User.findByIdAndUpdate(user._id, { $set: updates }, { new: true });
  }

  return {
    user,
    snapshot: formatSubscriptionSnapshot(user),
  };
}

/**
 * Atomically consumes 1 daily Like (prevents race conditions on concurrent Like requests).
 */
async function consumeDailyLike(userId) {
  const { snapshot } = await syncAndEvaluateSubscription(userId);
  const limit = snapshot.limits.dailyLikes;
  const historyEntry = { action: 'like', tier: snapshot.tier, at: new Date() };

  if (limit === null) {
    const updated = await User.findByIdAndUpdate(
      userId,
      {
        $inc: { 'subscriptionUsage.dailyLikesCount': 1 },
        $push: { 'subscriptionUsage.history': { $each: [historyEntry], $slice: -50 } },
      },
      { new: true },
    );
    return formatSubscriptionSnapshot(updated);
  }

  const updated = await User.findOneAndUpdate(
    {
      _id: userId,
      $or: [
        { 'subscriptionUsage.dailyLikesCount': { $lt: limit } },
        { 'subscriptionUsage.dailyLikesCount': { $exists: false } },
      ],
    },
    {
      $inc: { 'subscriptionUsage.dailyLikesCount': 1 },
      $push: { 'subscriptionUsage.history': { $each: [historyEntry], $slice: -50 } },
    },
    { new: true },
  );

  if (!updated) {
    throw new ApiError(
      429,
      'DAILY_LIKE_LIMIT_REACHED',
      `You have reached your daily limit of ${limit} Likes on the Free plan. Upgrade to Basic for Unlimited Likes.`,
      undefined,
      {
        feature: 'dailyLikes',
        used: limit,
        limit,
        remaining: 0,
        requiredPlan: 'basic',
      },
    );
  }

  return formatSubscriptionSnapshot(updated);
}

/**
 * Atomically consumes 1 Super Like within the active subscription billing cycle.
 */
async function consumeSuperLike(userId, hasNote = false) {
  const { snapshot } = await syncAndEvaluateSubscription(userId);
  const limit = snapshot.limits.monthlySuperLikes;

  if (limit <= 0) {
    throw new ApiError(
      403,
      'PLAN_UPGRADE_REQUIRED',
      'Super Like requires Basic, Gold, or Premium membership.',
      undefined,
      { feature: 'superLike', requiredPlan: 'basic' },
    );
  }

  if (hasNote && !snapshot.limits.canSendSuperLikeMessage) {
    throw new ApiError(
      403,
      'PLAN_UPGRADE_REQUIRED',
      'Sending a message with Super Like is exclusive to the Premium plan.',
      undefined,
      { feature: 'superLikeMessage', requiredPlan: 'premium' },
    );
  }

  const historyEntry = {
    action: 'super_like',
    tier: snapshot.tier,
    at: new Date(),
    meta: { hasNote: Boolean(hasNote) },
  };

  const updated = await User.findOneAndUpdate(
    {
      _id: userId,
      $or: [
        { 'subscriptionUsage.superLikesUsed': { $lt: limit } },
        { 'subscriptionUsage.superLikesUsed': { $exists: false } },
      ],
    },
    {
      $inc: { 'subscriptionUsage.superLikesUsed': 1 },
      $push: { 'subscriptionUsage.history': { $each: [historyEntry], $slice: -50 } },
    },
    { new: true },
  );

  if (!updated) {
    const nextPlan = snapshot.tier === 'basic' ? 'gold' : snapshot.tier === 'gold' ? 'premium' : null;
    throw new ApiError(
      429,
      'PLAN_LIMIT_EXCEEDED',
      `You have used all ${limit} Super Likes in this billing cycle on the ${snapshot.planName} plan.`,
      undefined,
      {
        feature: 'superLike',
        used: limit,
        limit,
        remaining: 0,
        requiredPlan: nextPlan,
      },
    );
  }

  return formatSubscriptionSnapshot(updated);
}

/**
 * Atomically consumes 1 Profile Boost and activates 30-minute Spotlight visibility.
 */
async function consumeProfileBoost(userId) {
  const { snapshot } = await syncAndEvaluateSubscription(userId);
  const limit = snapshot.limits.monthlyBoosts;

  if (limit <= 0) {
    throw new ApiError(
      403,
      'PLAN_UPGRADE_REQUIRED',
      'Profile Boost is available on Gold (1/month) and Premium (3/month) plans.',
      undefined,
      { feature: 'profileBoost', requiredPlan: 'gold' },
    );
  }

  const historyEntry = { action: 'boost', tier: snapshot.tier, at: new Date() };
  const updated = await User.findOneAndUpdate(
    {
      _id: userId,
      $or: [
        { 'subscriptionUsage.boostsUsed': { $lt: limit } },
        { 'subscriptionUsage.boostsUsed': { $exists: false } },
      ],
    },
    {
      $inc: { 'subscriptionUsage.boostsUsed': 1 },
      $push: { 'subscriptionUsage.history': { $each: [historyEntry], $slice: -50 } },
    },
    { new: true },
  );

  if (!updated) {
    throw new ApiError(
      429,
      'PLAN_LIMIT_EXCEEDED',
      `You have used all ${limit} Profile Boosts in this billing cycle.`,
      undefined,
      {
        feature: 'profileBoost',
        used: limit,
        limit,
        remaining: 0,
        requiredPlan: snapshot.tier === 'gold' ? 'premium' : null,
      },
    );
  }

  const boostedUntil = new Date(Date.now() + 30 * 60 * 1000);
  await Profile.updateOne({ userId }, { $set: { boostedUntil } });

  return {
    snapshot: formatSubscriptionSnapshot(updated),
    boostedUntil: boostedUntil.toISOString(),
  };
}

/**
 * Activates or changes a user's subscription while preserving billing-cycle usage counts
 * across upgrades/downgrades.
 */
async function activateSubscriptionForUser({ userId, tier, billing = 'monthly' }) {
  const normalizedTier = normalizeTier(tier);
  const now = new Date();
  const existing = await User.findById(userId);
  if (!existing) {
    throw new ApiError(404, 'USER_NOT_FOUND', 'User not found');
  }

  const previousTier = normalizeTier(existing.subscriptionTier);
  const existingCycleEnd = existing.subscriptionUsage?.cycleEndAt
    ? new Date(existing.subscriptionUsage.cycleEndAt)
    : null;
  const hasActiveCycle = existingCycleEnd && existingCycleEnd.getTime() > now.getTime();

  const expiresAt =
    normalizedTier === 'free' ? null : addBillingDuration(now, billing);

  const setFields = {
    subscriptionTier: normalizedTier,
    subscriptionStatus: normalizedTier === 'free' ? 'free' : 'active',
    subscriptionBilling: billing,
    subscriptionActivatedAt: now,
    subscriptionExpiresAt: expiresAt,
    'subscriptionUsage.history': [
      ...(existing.subscriptionUsage?.history || []).slice(-49),
      {
        action:
          TIER_RANK[normalizedTier] > TIER_RANK[previousTier]
            ? 'upgrade'
            : TIER_RANK[normalizedTier] < TIER_RANK[previousTier]
              ? 'downgrade'
              : 'activate',
        tier: normalizedTier,
        at: now,
        meta: { fromTier: previousTier, billing },
      },
    ],
  };

  if (!hasActiveCycle) {
    setFields['subscriptionUsage.cycleStartAt'] = now;
    setFields['subscriptionUsage.cycleEndAt'] = addBillingDuration(now, billing);
    setFields['subscriptionUsage.superLikesUsed'] = 0;
    setFields['subscriptionUsage.boostsUsed'] = 0;
  }

  const updated = await User.findByIdAndUpdate(
    userId,
    {
      $set: setFields,
      $unset: { subscriptionCanceledAt: 1 },
    },
    { new: true },
  );

  await Profile.updateOne(
    { userId },
    { $set: { subscriptionTier: normalizedTier } },
  );

  return {
    user: updated,
    snapshot: formatSubscriptionSnapshot(updated),
  };
}

/**
 * Express middleware to enforce minimum subscription tier on protected routes.
 */
function requireTier(minTier, featureName = 'premiumFeature') {
  const required = normalizeTier(minTier);
  return async (req, _res, next) => {
    try {
      const { user, snapshot } = await syncAndEvaluateSubscription(req.user._id);
      req.user = user;
      req.subscription = snapshot;
      if (TIER_RANK[snapshot.tier] < TIER_RANK[required]) {
        return next(
          new ApiError(
            403,
            'PLAN_UPGRADE_REQUIRED',
            `${featureName} requires ${getPlanDefinition(required).name} plan or higher.`,
            undefined,
            {
              feature: featureName,
              currentTier: snapshot.tier,
              requiredPlan: required,
            },
          ),
        );
      }
      return next();
    } catch (err) {
      return next(err);
    }
  };
}

module.exports = {
  TIER_RANK,
  PLAN_DEFINITIONS,
  normalizeTier,
  getPlanDefinition,
  formatSubscriptionSnapshot,
  syncAndEvaluateSubscription,
  consumeDailyLike,
  consumeSuperLike,
  consumeProfileBoost,
  activateSubscriptionForUser,
  requireTier,
};
