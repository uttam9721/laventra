const { asyncHandler } = require('../middlewares/error.middleware');
const Notification = require('../models/Notification.model');
const User = require('../models/User.model');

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
    priceMonthlyInr: 499,
    priceLabel: '₹499',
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
    priceMonthlyInr: 999,
    priceLabel: '₹999',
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
    priceMonthlyInr: 1999,
    priceLabel: '₹1,999',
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
    timestamp: new Date().toISOString(),
  });
});

const selectPlan = asyncHandler(async (req, res) => {
  const { tier } = req.body;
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

  res.status(200).json({
    success: true,
    data: {
      currentTier: user.subscriptionTier,
      activatedAt: user.subscriptionActivatedAt.toISOString(),
      isDemoPlan: true,
    },
    message: `${tier.toUpperCase()} plan activated`,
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
  selectPlan,
  listNotifications,
  markNotificationRead,
  markAllRead,
  clearNotifications,
};
