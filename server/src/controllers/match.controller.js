const { asyncHandler, ApiError } = require('../middlewares/error.middleware');
const Profile = require('../models/Profile.model');
const Interest = require('../models/Interest.model');
const Shortlist = require('../models/Shortlist.model');
const SkipBlock = require('../models/SkipBlock.model');
const User = require('../models/User.model');
const { serializeCandidate } = require('../services/match.service');

const escapeRegex = (value) => String(value).slice(0, 80).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const getDiscoverFeed = asyncHandler(async (req, res) => {
  const userProfile = await Profile.findOne({ userId: req.user._id });
  const [excluded, shortlistedRows, sentInterestRows, hiddenUsers] = await Promise.all([
    SkipBlock.find({
      userId: req.user._id,
      action: { $in: ['skip', 'block'] },
    }).select('profileId'),
    Shortlist.find({ userId: req.user._id }).select('profileId'),
    Interest.find({ userId: req.user._id, direction: 'sent' }).select('profileId'),
    User.find({ 'privacy.profileVisible': false }).select('_id'),
  ]);

  const excludedIdSet = new Set([
    ...excluded.map((e) => String(e.profileId)),
    ...shortlistedRows.map((s) => String(s.profileId)),
    ...sentInterestRows.map((i) => String(i.profileId)),
  ]);
  const excludedIds = Array.from(excludedIdSet);
  const hiddenUserIds = hiddenUsers.map((user) => user._id);
  const shortlistedSet = new Set(shortlistedRows.map((s) => String(s.profileId)));

  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));

  const targetGender = userProfile?.gender === 'Female' ? 'Male' : 'Female';
  const candidates = await Profile.find({
    _id: { $nin: excludedIds },
    userId: { $nin: [req.user._id, ...hiddenUserIds] },
    gender: targetGender,
    onboardingCompleted: true,
  });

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

  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const skip = (page - 1) * limit;
  const paginated = items.slice(skip, skip + limit);

  res.status(200).json({
    success: true,
    data: paginated,
    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasMore: page < totalPages,
    },
    timestamp: new Date().toISOString(),
  });
});

const searchProfiles = asyncHandler(async (req, res) => {
  const userProfile = await Profile.findOne({ userId: req.user._id });
  const [blocked, hiddenUsers] = await Promise.all([SkipBlock.find({
    userId: req.user._id,
    action: 'block',
  }).select('profileId'), User.find({ 'privacy.profileVisible': false }).select('_id')]);
  const blockedIds = blocked.map((b) => b.profileId);
  const hiddenUserIds = hiddenUsers.map((user) => user._id);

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

  const targetGender = userProfile?.gender === 'Female' ? 'Male' : 'Female';
  const filter = {
    _id: { $nin: blockedIds },
    userId: { $nin: [req.user._id, ...hiddenUserIds] },
    gender: targetGender,
    onboardingCompleted: true,
  };

  if (religion && religion !== 'All') filter.religion = religion;
  if (maritalStatus && maritalStatus !== 'All') filter.maritalStatus = maritalStatus;
  if (city) filter.city = new RegExp(escapeRegex(city.trim()), 'i');
  if (community) filter.community = new RegExp(escapeRegex(community.trim()), 'i');
  if (education && education.toLowerCase() !== 'any') {
    filter.education = new RegExp(escapeRegex(education.trim()), 'i');
  }
  if (profession) filter.profession = new RegExp(escapeRegex(profession.trim()), 'i');
  if (verifiedOnly === 'true') filter.verificationStatus = 'verified';

  if (ageMin || ageMax) {
    const minAge = Number(ageMin);
    const maxAge = Number(ageMax);
    filter.age = {};
    if (Number.isFinite(minAge)) filter.age.$gte = Math.max(18, Math.min(90, minAge));
    if (Number.isFinite(maxAge)) filter.age.$lte = Math.max(18, Math.min(90, maxAge));
  }

  if (heightMinInches || heightMaxInches) {
    filter.heightInches = {};
    const minHeight = Number(heightMinInches);
    const maxHeight = Number(heightMaxInches);
    if (Number.isFinite(minHeight)) filter.heightInches.$gte = Math.max(48, Math.min(96, minHeight));
    if (Number.isFinite(maxHeight)) filter.heightInches.$lte = Math.max(48, Math.min(96, maxHeight));
  }

  if (query && query.trim()) {
    const rx = new RegExp(escapeRegex(query.trim()), 'i');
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

  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));

  const [docs, shortlistedRows] = await Promise.all([
    Profile.find(filter),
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

  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const skip = (page - 1) * limit;
  const paginated = items.slice(skip, skip + limit);

  res.status(200).json({
    success: true,
    data: paginated,
    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasMore: page < totalPages,
    },
    timestamp: new Date().toISOString(),
  });
});

const getProfileById = asyncHandler(async (req, res) => {
  const userProfile = await Profile.findOne({ userId: req.user._id });
  const doc = await Profile.findById(req.params.id);
  if (!doc) {
    throw new ApiError(404, 'PROFILE_NOT_FOUND', 'Candidate profile not found');
  }
  if (doc.userId && String(doc.userId) !== String(req.user._id)) {
    const hidden = await User.exists({ _id: doc.userId, 'privacy.profileVisible': false });
    if (hidden) throw new ApiError(404, 'PROFILE_NOT_FOUND', 'Candidate profile not found');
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

const getWhoLikedMe = asyncHandler(async (req, res) => {
  const userProfile = await Profile.findOne({ userId: req.user._id });
  if (!userProfile) {
    return res.status(200).json({
      success: true,
      data: { profiles: [], total: 0 },
      pagination: { page: 1, limit: 20, total: 0, totalPages: 1, hasMore: false },
      timestamp: new Date().toISOString(),
    });
  }

  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));

  const [incomingShortlists, myShortlist, excludedRows, myInterests, hiddenUsers] = await Promise.all([
    Shortlist.find({ profileId: userProfile._id }).sort({ createdAt: -1 }).lean(),
    Shortlist.find({ userId: req.user._id }).select('profileId').lean(),
    SkipBlock.find({
      userId: req.user._id,
      action: { $in: ['skip', 'block'] },
    }).select('profileId').lean(),
    Interest.find({
      $or: [{ userId: req.user._id }, { targetUserId: req.user._id }],
    }).lean(),
    User.find({ 'privacy.profileVisible': false }).select('_id').lean(),
  ]);

  const incomingLikes = [
    ...incomingShortlists.map((row) => ({ userId: row.userId, createdAt: row.createdAt })),
    ...myInterests
      .filter((row) => String(row.targetUserId) === String(req.user._id) && row.status !== 'declined')
      .map((row) => ({ userId: row.userId, createdAt: row.createdAt })),
  ].sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));

  const likerUserIds = incomingLikes
    .map((row) => row.userId)
    .filter((id) => String(id) !== String(req.user._id));

  if (!likerUserIds.length) {
    return res.status(200).json({
      success: true,
      data: { profiles: [], total: 0 },
      pagination: { page, limit, total: 0, totalPages: 1, hasMore: false },
      timestamp: new Date().toISOString(),
    });
  }

  const excludedProfileSet = new Set(excludedRows.map((e) => String(e.profileId)));
  const hiddenUserSet = new Set(hiddenUsers.map((u) => String(u._id)));
  const myShortlistSet = new Set(myShortlist.map((s) => String(s.profileId)));

  const interestByUser = new Map();
  myInterests.forEach((intDoc) => {
    const otherUserId =
      String(intDoc.userId) === String(req.user._id)
        ? String(intDoc.targetUserId)
        : String(intDoc.userId);
    const prev = interestByUser.get(otherUserId);
    if (!prev || intDoc.status === 'accepted') {
      interestByUser.set(otherUserId, intDoc);
    }
  });

  const likerProfiles = await Profile.find({
    userId: { $in: likerUserIds },
    onboardingCompleted: true,
  });

  const profileByUserId = new Map(
    likerProfiles.map((doc) => [String(doc.userId), doc]),
  );

  const enriched = [];
  const seenProfileIds = new Set();

  for (const likeRow of incomingLikes) {
    const uid = String(likeRow.userId);
    if (hiddenUserSet.has(uid)) continue;
    const doc = profileByUserId.get(uid);
    if (!doc) continue;
    const pid = String(doc._id);
    if (excludedProfileSet.has(pid) || seenProfileIds.has(pid)) continue;
    seenProfileIds.add(pid);

    const serialized = serializeCandidate(doc, userProfile);
    const likedBack = myShortlistSet.has(pid);
    const intDoc = interestByUser.get(uid);
    const interestStatus = intDoc
      ? intDoc.status === 'accepted'
        ? 'mutual'
        : String(intDoc.userId) === String(req.user._id)
          ? 'sent'
          : 'received'
      : 'none';

    enriched.push({
      ...serialized,
      liked: likedBack,
      isShortlisted: likedBack,
      likedMe: true,
      likedAt: likeRow.createdAt,
      isMutualLike: likedBack || interestStatus === 'mutual',
      status: interestStatus,
    });
  }

  const total = enriched.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const skip = (page - 1) * limit;
  const paginated = enriched.slice(skip, skip + limit);

  return res.status(200).json({
    success: true,
    data: {
      profiles: paginated,
      total,
    },
    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasMore: page < totalPages,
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

  const targetProfile = await Profile.findById(profileId).select('userId').lean();
  const io = req.app.get('io');
  if (io && targetProfile?.userId && String(targetProfile.userId) !== String(req.user._id)) {
    io.to(String(targetProfile.userId)).emit('shortlist:received', {
      fromUserId: String(req.user._id),
      profileId: String(profileId),
    });
  }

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

  const io = req.app.get('io');
  if (io) {
    io.to(`user:${String(req.user._id)}`).emit('profile:updated', {
      profileId: req.params.id,
      blocked: true,
    });
    const target = await Profile.findById(req.params.id).select('userId');
    if (target?.userId) {
      io.to(`user:${String(target.userId)}`).emit('profile:updated', {
        profileId: req.params.id,
        blocked: true,
      });
    }
  }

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

const getReportedProfiles = asyncHandler(async (req, res) => {
  const userProfile = await Profile.findOne({ userId: req.user._id });
  const rows = await SkipBlock.find({
    userId: req.user._id,
    action: 'report',
  })
    .sort({ updatedAt: -1 })
    .populate('profileId');

  const items = rows
    .filter((r) => r.profileId)
    .map((r) => ({
      ...serializeCandidate(r.profileId, userProfile),
      reportReason: r.reason || 'Reported',
      reportedAt: r.updatedAt || r.createdAt,
    }));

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
  getWhoLikedMe,
  toggleShortlist,
  skipProfile,
  resetSkipped,
  getBlockedProfiles,
  getReportedProfiles,
  blockProfile,
  unblockProfile,
  reportProfile,
  getProfileById,
};
