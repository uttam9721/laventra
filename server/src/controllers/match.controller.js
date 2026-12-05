const { asyncHandler, ApiError } = require('../middlewares/error.middleware');
const Profile = require('../models/Profile.model');
const Shortlist = require('../models/Shortlist.model');
const SkipBlock = require('../models/SkipBlock.model');
const { serializeCandidate } = require('../services/match.service');

const getDiscoverFeed = asyncHandler(async (req, res) => {
  const userProfile = await Profile.findOne({ userId: req.user._id });
  const excluded = await SkipBlock.find({
    userId: req.user._id,
    action: { $in: ['skip', 'block'] },
  }).select('profileId');

  const excludedIds = excluded.map((e) => e.profileId);
  const targetGender = userProfile?.gender === 'Female' ? 'Male' : 'Female';

  const candidates = await Profile.find({
    _id: { $nin: excludedIds },
    userId: { $ne: req.user._id },
    gender: targetGender,
    onboardingCompleted: true,
  }).limit(50);

  const items = candidates
    .map((doc) => serializeCandidate(doc, userProfile))
    .sort((a, b) => b.matchPercentage - a.matchPercentage);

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

  const docs = await Profile.find(filter).limit(60);
  const items = docs
    .map((doc) => serializeCandidate(doc, userProfile))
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
  res.status(200).json({
    success: true,
    data: serializeCandidate(doc, userProfile),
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

module.exports = {
  getDiscoverFeed,
  searchProfiles,
  getProfileById,
  getShortlist,
  toggleShortlist,
  skipProfile,
  resetSkipped,
  blockProfile,
  reportProfile,
};
