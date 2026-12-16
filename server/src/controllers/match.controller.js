const { asyncHandler, ApiError } = require('../middlewares/error.middleware');
const Profile = require('../models/Profile.model');
const Interest = require('../models/Interest.model');
const Shortlist = require('../models/Shortlist.model');
const SkipBlock = require('../models/SkipBlock.model');
const { serializeCandidate } = require('../services/match.service');

const getDiscoverFeed = asyncHandler(async (req, res) => {
  const userProfile = await Profile.findOne({ userId: req.user._id });
  const [excluded, shortlistedRows] = await Promise.all([
    SkipBlock.find({
      userId: req.user._id,
      action: { $in: ['skip', 'block'] },
    }).select('profileId'),
    Shortlist.find({ userId: req.user._id }).select('profileId'),
  ]);

  const excludedIds = excluded.map((e) => e.profileId);
  const shortlistedSet = new Set(shortlistedRows.map((s) => String(s.profileId)));

  const targetGender = userProfile?.gender === 'Female' ? 'Male' : 'Female';
  const candidates = await Profile.find({
    _id: { $nin: excludedIds },
    userId: { $ne: req.user._id },
    gender: targetGender,
    onboardingCompleted: true,
  }).limit(50);

  const userCity = String(userProfile?.city || '').trim().toLowerCase();
  const userState = String(userProfile?.state || '').trim().toLowerCase();

  const items = candidates
    .map((doc) => {
      const serialized = serializeCandidate(doc, userProfile);
      const isLiked = shortlistedSet.has(serialized.id);
      const candCity = String(serialized.city || '').trim().toLowerCase();
      const candState = String(serialized.state || '').trim().toLowerCase();
      const locationRank =
        userCity && candCity && (candCity === userCity || candCity.includes(userCity) || userCity.includes(candCity))
          ? 2
          : userState && candState && candState === userState
            ? 1
            : 0;
      return {
        ...serialized,
        liked: isLiked,
        isShortlisted: isLiked,
        sameLocation: locationRank > 0,
        _locationRank: locationRank,
      };
    })
    .sort((a, b) => (b._locationRank - a._locationRank) || (b.matchPercentage - a.matchPercentage))
    .map(({ _locationRank, ...rest }) => rest);

  res.status(200).json({
    success: true,
    data: items,
    timestamp: new Date().toISOString(),
  });
});

const searchProfiles = asyncHandler(async (req, res) => {
  const userProfile = await Profile.findOne({ userId: req.user._id });
  const blocked = await SkipBlock.find({
    userId: req.user._id,
    action: 'block',
  }).select('profileId');
  const blockedIds = blocked.map((b) => b.profileId);

  const {
    query,
    city,
    religion,
    community,
    ageMin,
    ageMax,
    heightMinInches,
    heightMaxInches,
    education,
    profession,
    maritalStatus,
    verifiedOnly,
  } = req.query;

  const filter = {
    _id: { $nin: blockedIds },
    userId: { $ne: req.user._id },
    gender: 'Female',
    onboardingCompleted: true,
  };

  if (religion && religion !== 'All') filter.religion = religion;
  if (maritalStatus && maritalStatus !== 'All') filter.maritalStatus = maritalStatus;
  if (city) filter.city = new RegExp(city.trim(), 'i');
  if (community) filter.community = new RegExp(community.trim(), 'i');
  if (education && education.toLowerCase() !== 'any') {
    filter.education = new RegExp(education.trim(), 'i');
  }
  if (profession) filter.profession = new RegExp(profession.trim(), 'i');
  if (verifiedOnly === 'true') filter.verificationStatus = 'verified';

  if (ageMin || ageMax) {
    filter.age = {};
    if (ageMin) filter.age.$gte = Number(ageMin);
    if (ageMax) filter.age.$lte = Number(ageMax);
  }

  if (heightMinInches || heightMaxInches) {
    filter.heightInches = {};
    if (heightMinInches) filter.heightInches.$gte = Number(heightMinInches);
    if (heightMaxInches) filter.heightInches.$lte = Number(heightMaxInches);
  }

  if (query && query.trim()) {
    const rx = new RegExp(query.trim(), 'i');
    filter.$or = [
      { fullName: rx },
      { city: rx },
      { state: rx },
      { profession: rx },
      { community: rx },
      { religion: rx },
      { education: rx },
    ];
  }

  const [docs, shortlistedRows] = await Promise.all([
    Profile.find(filter).limit(60),
    Shortlist.find({ userId: req.user._id }).select('profileId'),
  ]);
  const shortlistedSet = new Set(shortlistedRows.map((s) => String(s.profileId)));
  const items = docs
    .map((doc) => {
      const serialized = serializeCandidate(doc, userProfile);
      const isLiked = shortlistedSet.has(serialized.id);
      return { ...serialized, liked: isLiked, isShortlisted: isLiked };
    })
    .sort((a, b) => b.matchPercentage - a.matchPercentage);

  res.status(200).json({
    success: true,
    data: items,
    timestamp: new Date().toISOString(),
  });
});

const getProfileById = asyncHandler(async (req, res) => {
  const userProfile = await Profile.findOne({ userId: req.user._id });
  const doc = await Profile.findById(req.params.id);
  if (!doc) {
    throw new ApiError(404, 'PROFILE_NOT_FOUND', 'Candidate profile not found');
  }
  const isShortlisted = Boolean(
    await Shortlist.exists({ userId: req.user._id, profileId: doc._id }),
  );
  const serialized = serializeCandidate(doc, userProfile);
  res.status(200).json({
    success: true,
    data: { ...serialized, liked: isShortlisted, isShortlisted },
    timestamp: new Date().toISOString(),
  });
});

const getShortlist = asyncHandler(async (req, res) => {
  const userProfile = await Profile.findOne({ userId: req.user._id });
  const rows = await Shortlist.find({ userId: req.user._id })
    .populate('profileId')
    .sort({ createdAt: -1 });

  const items = rows
    .filter((r) => r.profileId)
    .map((r) => serializeCandidate(r.profileId, userProfile));

  res.status(200).json({
    success: true,
    data: {
      ids: items.map((i) => i.id),
      profiles: items,
    },
    timestamp: new Date().toISOString(),
  });
});

const toggleShortlist = asyncHandler(async (req, res) => {
  const profileId = req.params.id;
  const existing = await Shortlist.findOne({ userId: req.user._id, profileId });
  if (existing) {
    await existing.deleteOne();
    return res.status(200).json({
      success: true,
      data: { shortlisted: false, profileId },
      message: 'Removed from shortlist',
      timestamp: new Date().toISOString(),
    });
  }

  await Shortlist.create({ userId: req.user._id, profileId });
  return res.status(201).json({
    success: true,
    data: { shortlisted: true, profileId },
    message: 'Added to shortlist',
    timestamp: new Date().toISOString(),
  });
});

const skipProfile = asyncHandler(async (req, res) => {
  await SkipBlock.findOneAndUpdate(
    { userId: req.user._id, profileId: req.params.id, action: 'skip' },
    { $set: { action: 'skip' } },
    { upsert: true },
  );
  res.status(200).json({
    success: true,
    data: { skipped: true, profileId: req.params.id },
    timestamp: new Date().toISOString(),
  });
});

const resetSkipped = asyncHandler(async (req, res) => {
  await SkipBlock.deleteMany({ userId: req.user._id, action: 'skip' });
  res.status(200).json({
    success: true,
    data: { reset: true },
    timestamp: new Date().toISOString(),
  });
});

const blockProfile = asyncHandler(async (req, res) => {
  await SkipBlock.findOneAndUpdate(
    { userId: req.user._id, profileId: req.params.id, action: 'block' },
    { $set: { action: 'block' } },
    { upsert: true },
  );
  await Shortlist.deleteOne({ userId: req.user._id, profileId: req.params.id });
  res.status(200).json({
    success: true,
    data: { blocked: true, profileId: req.params.id },
    timestamp: new Date().toISOString(),
  });
});

const reportProfile = asyncHandler(async (req, res) => {
  await SkipBlock.findOneAndUpdate(
    { userId: req.user._id, profileId: req.params.id, action: 'report' },
    { $set: { action: 'report', reason: req.body.reason } },
    { upsert: true },
  );
  res.status(201).json({
    success: true,
    data: { reported: true, profileId: req.params.id },
    message: 'Report submitted',
    timestamp: new Date().toISOString(),
  });
});

const getMutualMatches = asyncHandler(async (req, res) => {
  const userProfile = await Profile.findOne({ userId: req.user._id });
  const accepted = await Interest.find({
    userId: req.user._id,
    status: 'accepted',
  }).populate('profileId');

  const seen = new Set();
  const items = [];
  for (const row of accepted) {
    if (!row.profileId) continue;
    const pid = String(row.profileId._id);
    if (seen.has(pid)) continue;
    seen.add(pid);
    items.push(serializeCandidate(row.profileId, userProfile));
  }

  res.status(200).json({
    success: true,
    data: items,
    timestamp: new Date().toISOString(),
  });
});

const getBlockedProfiles = asyncHandler(async (req, res) => {
  const userProfile = await Profile.findOne({ userId: req.user._id });
  const rows = await SkipBlock.find({
    userId: req.user._id,
    action: 'block',
  }).populate('profileId');

  const items = rows
    .filter((r) => r.profileId)
    .map((r) => serializeCandidate(r.profileId, userProfile));

  res.status(200).json({
    success: true,
    data: items,
    timestamp: new Date().toISOString(),
  });
});

const unblockProfile = asyncHandler(async (req, res) => {
  await SkipBlock.deleteOne({
    userId: req.user._id,
    profileId: req.params.id,
    action: 'block',
  });
  res.status(200).json({
    success: true,
    data: { unblocked: true, profileId: req.params.id },
    message: 'Profile unblocked',
    timestamp: new Date().toISOString(),
  });
});

module.exports = {
  getDiscoverFeed,
  searchProfiles,
  getMutualMatches,
  getShortlist,
  toggleShortlist,
  skipProfile,
  resetSkipped,
  getBlockedProfiles,
  blockProfile,
  unblockProfile,
  reportProfile,
  getProfileById,
};
