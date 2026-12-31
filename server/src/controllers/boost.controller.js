const { asyncHandler } = require('../middlewares/error.middleware');
const BoostSession = require('../models/BoostSession.model');
const Profile = require('../models/Profile.model');
const {
  consumeProfileBoost,
  syncAndEvaluateSubscription,
  getAdminPlanLimitOverrides,
} = require('../services/subscription.service');

const activateBoost = asyncHandler(async (req, res) => {
  const result = await consumeProfileBoost(req.user._id);
  res.status(200).json({
    success: true,
    data: result,
    message: 'Profile Boost activated for 30 minutes!',
    timestamp: new Date().toISOString(),
  });
});

const getBoostStatus = asyncHandler(async (req, res) => {
  const now = new Date();
  await BoostSession.updateMany(
    { userId: req.user._id, status: 'active', expiresAt: { $lte: now } },
    { $set: { status: 'expired' } },
  );

  const [profile, activeSession, { snapshot }] = await Promise.all([
    Profile.findOne({ userId: req.user._id }).select('boostedUntil').lean(),
    BoostSession.findOne({ userId: req.user._id, status: 'active', expiresAt: { $gt: now } })
      .sort({ expiresAt: -1 })
      .lean(),
    syncAndEvaluateSubscription(req.user._id),
  ]);

  const boostedUntil =
    activeSession?.expiresAt ||
    (profile?.boostedUntil && new Date(profile.boostedUntil) > now ? profile.boostedUntil : null);
  const isActive = Boolean(boostedUntil && new Date(boostedUntil).getTime() > now.getTime());
  const remainingSeconds = isActive
    ? Math.max(0, Math.floor((new Date(boostedUntil).getTime() - now.getTime()) / 1000))
    : 0;

  res.status(200).json({
    success: true,
    data: {
      isActive,
      boostedUntil: isActive ? new Date(boostedUntil).toISOString() : null,
      remainingSeconds,
      tier: snapshot.tier,
      usage: snapshot.usage.boosts,
    },
    timestamp: new Date().toISOString(),
  });
});

const getBoostUsage = asyncHandler(async (req, res) => {
  const { snapshot } = await syncAndEvaluateSubscription(req.user._id);
  const overrides = await getAdminPlanLimitOverrides(snapshot.tier);
  const allowed =
    overrides && typeof overrides.monthlyBoosts === 'number'
      ? overrides.monthlyBoosts
      : snapshot.limits.monthlyBoosts;
  const used = snapshot.usage.boosts.used || 0;

  res.status(200).json({
    success: true,
    data: {
      tier: snapshot.tier,
      allowed,
      used,
      remaining: Math.max(0, allowed - used),
      cycleStartAt: snapshot.cycleStartAt,
      cycleEndAt: snapshot.cycleEndAt,
    },
    timestamp: new Date().toISOString(),
  });
});

const getBoostHistory = asyncHandler(async (req, res) => {
  const now = new Date();
  await BoostSession.updateMany(
    { userId: req.user._id, status: 'active', expiresAt: { $lte: now } },
    { $set: { status: 'expired' } },
  );

  const sessions = await BoostSession.find({ userId: req.user._id })
    .sort({ startedAt: -1 })
    .limit(30)
    .lean();

  res.status(200).json({
    success: true,
    data: sessions.map((s) => ({
      id: String(s._id),
      startedAt: s.startedAt.toISOString(),
      expiresAt: s.expiresAt.toISOString(),
      durationMinutes: s.durationMinutes,
      status: s.status,
      tierAtActivation: s.tierAtActivation,
    })),
    timestamp: new Date().toISOString(),
  });
});

module.exports = {
  activateBoost,
  getBoostStatus,
  getBoostUsage,
  getBoostHistory,
};
