import { asyncHandler, ApiError } from '../middlewares/error.middleware.js';
import AdminConfig from '../models/AdminConfig.model.js';
import LaunchLocation from '../models/LaunchLocation.model.js';
import Profile from '../models/Profile.model.js';
import Interest from '../models/Interest.model.js';
import Notification from '../models/Notification.model.js';
import Shortlist from '../models/Shortlist.model.js';
import SkipBlock from '../models/SkipBlock.model.js';
import User from '../models/User.model.js';
import { ensureLaunchLocationsSeeded } from '../services/geoLaunch.service.js';
import {
  loadPrivacyContext,
  getCandidateSerializationOptions,
  serializeCandidate,
} from '../services/match.service.js';
import {
  consumeDailyLike,
  syncAndEvaluateSubscription,
  getAdminPlanLimitOverrides,
} from '../services/subscription.service.js';
import {
  buildAdvancedProfileQuery,
  resolveCityCoordinates,
  SEARCH_PROJECTION,
} from '../services/searchFilter.service.js';

const getDiscoverFeed = asyncHandler(async (req, res) => {
  await ensureLaunchLocationsSeeded();
  const [userProfile, excluded, shortlistedRows, sentInterestRows, hiddenUsers, allLaunchLocations, cfg] = await Promise.all([
    Profile.findOne({ userId: req.user._id }).select('gender city state').lean(),
    SkipBlock.find({
      userId: req.user._id,
      action: { $in: ['skip', 'block'] },
    }).select('profileId').lean(),
    Shortlist.find({ userId: req.user._id }).select('profileId').lean(),
    Interest.find({ userId: req.user._id, direction: 'sent' }).select('profileId').lean(),
    User.find({ $or: [{ 'privacy.profileVisible': false }, { isSuspended: true }] }).select('_id').lean(),
    LaunchLocation.find().select('cityName cityAliases isActive').lean(),
    AdminConfig.findOne({ key: 'default' }).select('settings.locationRestrictionEnabled').lean(),
  ]);
  const locationRestrictionEnabled = cfg?.settings?.locationRestrictionEnabled !== false;

  const excludedIdSet = new Set([
    ...excluded.map((e) => String(e.profileId)),
    ...sentInterestRows.map((i) => String(i.profileId)),
  ]);
  const excludedIds = Array.from(excludedIdSet);
  const hiddenUserIds = hiddenUsers.map((user) => user._id);
  const shortlistedSet = new Set(shortlistedRows.map((s) => String(s.profileId)));

  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));
  const skip = (page - 1) * limit;

  const inactiveCityNames = [];
  for (const loc of allLaunchLocations) {
    if (!loc.isActive) {
      inactiveCityNames.push(new RegExp(`^${loc.cityName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'));
      for (const alias of loc.cityAliases || []) {
        inactiveCityNames.push(new RegExp(`^${alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'));
      }
    }
  }

  const targetGender = userProfile?.gender === 'Female' ? 'Male' : 'Female';
  const discoverFilter = {
    _id: { $nin: excludedIds },
    userId: { $nin: [req.user._id, ...hiddenUserIds] },
    isDemoSeed: { $ne: true },
    gender: targetGender,
    onboardingCompleted: true,
    'privacySettings.profileVisibility': { $ne: 'Private' },
  };

  if (locationRestrictionEnabled && inactiveCityNames.length > 0) {
    discoverFilter.city = { $nin: inactiveCityNames };
  }

  if (locationRestrictionEnabled && req.query.crossCity !== 'true' && userProfile?.city) {
    const userCityLower = String(userProfile.city).trim().toLowerCase();
    const matchedLoc = allLaunchLocations.find(
      (loc) =>
        loc.cityName.toLowerCase() === userCityLower ||
        (loc.cityAliases || []).some((a) => a.toLowerCase() === userCityLower),
    );
    const cityVariants = matchedLoc
      ? [matchedLoc.cityName, ...(matchedLoc.cityAliases || [])]
      : [userProfile.city];
    const cityRegexes = cityVariants.map(
      (c) => new RegExp(`^${String(c).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'),
    );
    discoverFilter.$and = [
      ...(discoverFilter.city ? [{ city: discoverFilter.city }] : []),
      { city: { $in: cityRegexes } },
    ];
    delete discoverFilter.city;
  }

  const [candidates, total] = await Promise.all([
    Profile.find(discoverFilter, SEARCH_PROJECTION)
      .sort({ boostedUntil: -1, lastActiveAt: -1, createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Profile.countDocuments(discoverFilter),
  ]);

  const userCity = String(userProfile?.city || '').trim().toLowerCase();
  const userState = String(userProfile?.state || '').trim().toLowerCase();
  const privacyCtx = await loadPrivacyContext(candidates, req.user);

  const items = candidates
    .map((doc) => {
      const serialized = serializeCandidate(
        doc,
        userProfile,
        getCandidateSerializationOptions(doc, privacyCtx),
      );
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
    .sort((a, b) => (Number(b.isBoosted) - Number(a.isBoosted)) || (b._locationRank - a._locationRank) || (b.matchPercentage - a.matchPercentage))
    .map(({ _locationRank, ...rest }) => rest);

  const totalPages = Math.max(1, Math.ceil(total / limit));

  res.status(200).json({
    success: true,
    data: items,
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
  const [{ snapshot }, userProfile, blocked, hiddenUsers] = await Promise.all([
    syncAndEvaluateSubscription(req.user._id),
    Profile.findOne({ userId: req.user._id }).lean(),
    SkipBlock.find({ userId: req.user._id, action: 'block' }).select('profileId').lean(),
    User.find({ 'privacy.profileVisible': false }).select('_id').lean(),
  ]);

  const blockedIds = blocked.map((b) => b.profileId);
  const hiddenUserIds = hiddenUsers.map((user) => user._id);

  let likedMeUserIds = null;
  if (String(req.query.likedMeOnly) === 'true' && userProfile) {
    const [incomingShortlists, incomingInterests] = await Promise.all([
      Shortlist.find({ profileId: userProfile._id }).select('userId').lean(),
      Interest.find({ targetUserId: req.user._id, status: { $ne: 'declined' } }).select('userId').lean(),
    ]);
    likedMeUserIds = Array.from(
      new Set([
        ...incomingShortlists.map((s) => s.userId),
        ...incomingInterests.map((i) => i.userId),
      ]),
    );
  }

  const { mongoFilter, mongoSort } = buildAdvancedProfileQuery({
    queryParams: req.query,
    userTier: snapshot.tier,
    reqUserId: req.user._id,
    userProfile,
    excludedProfileIds: blockedIds,
    hiddenUserIds,
    likedMeUserIds,
  });

  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));
  const skip = (page - 1) * limit;

  const [docs, total, shortlistedRows] = await Promise.all([
    Profile.find(mongoFilter, SEARCH_PROJECTION)
      .sort(mongoSort)
      .skip(skip)
      .limit(limit)
      .lean(),
    Profile.countDocuments(mongoFilter),
    Shortlist.find({ userId: req.user._id }).select('profileId').lean(),
  ]);

  const shortlistedSet = new Set(shortlistedRows.map((s) => String(s.profileId)));
  const privacyCtx = await loadPrivacyContext(docs, req.user);
  const minCompatibility = Number(req.query.minCompatibility);

  let items = docs.map((doc) => {
    const serialized = serializeCandidate(
      doc,
      userProfile,
      getCandidateSerializationOptions(doc, privacyCtx),
    );
    const isLiked = shortlistedSet.has(serialized.id);
    return { ...serialized, liked: isLiked, isShortlisted: isLiked };
  });

  if (snapshot.tier === 'premium' && Number.isFinite(minCompatibility) && minCompatibility > 0) {
    items = items.filter((item) => item.matchPercentage >= minCompatibility);
  }

  if (String(req.query.sortBy || '').toLowerCase() === 'compatibility') {
    items.sort((a, b) => b.matchPercentage - a.matchPercentage);
  }

  const totalPages = Math.max(1, Math.ceil(total / limit));

  res.status(200).json({
    success: true,
    data: items,
    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasMore: page < totalPages,
    },
    meta: {
      tier: snapshot.tier,
      appliedFilterLevel: snapshot.limits.filterLevel,
    },
    timestamp: new Date().toISOString(),
  });
});

const getProfileById = asyncHandler(async (req, res) => {
  const userProfile = await Profile.findOne({ userId: req.user._id });
  const doc = await Profile.findById(req.params.id);
  if (!doc || doc.isDemoSeed) {
    throw new ApiError(404, 'PROFILE_NOT_FOUND', 'Candidate profile not found');
  }
  if (doc.userId && String(doc.userId) !== String(req.user._id)) {
    const hidden = await User.exists({ _id: doc.userId, 'privacy.profileVisible': false });
    if (hidden) throw new ApiError(404, 'PROFILE_NOT_FOUND', 'Candidate profile not found');
  }
  const [isShortlisted, privacyCtx] = await Promise.all([
    Shortlist.exists({ userId: req.user._id, profileId: doc._id }),
    loadPrivacyContext([doc], req.user),
  ]);
  const serialized = serializeCandidate(
    doc,
    userProfile,
    getCandidateSerializationOptions(doc, privacyCtx),
  );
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

  const validDocs = rows.filter((r) => r.profileId && !r.profileId.isDemoSeed).map((r) => r.profileId);
  const profileIds = validDocs.map((d) => d._id);
  const [privacyCtx, interestRows] = await Promise.all([
    loadPrivacyContext(validDocs, req.user),
    profileIds.length
      ? Interest.find({ userId: req.user._id, profileId: { $in: profileIds } })
          .select('profileId direction status')
          .lean()
      : [],
  ]);

  const statusByProfileId = new Map();
  for (const ir of interestRows) {
    const pid = String(ir.profileId);
    if (ir.status === 'accepted') {
      statusByProfileId.set(pid, 'mutual');
    } else if (ir.direction === 'sent' && ir.status === 'pending' && !statusByProfileId.has(pid)) {
      statusByProfileId.set(pid, 'sent');
    }
  }

  const items = validDocs.map((doc) => {
    const interestStatus = statusByProfileId.get(String(doc._id)) || 'none';
    return {
      ...serializeCandidate(doc, userProfile, getCandidateSerializationOptions(doc, privacyCtx)),
      liked: true,
      isShortlisted: true,
      status: interestStatus,
      interestStatus,
    };
  });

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
  const userProfile = await Profile.findOne({ userId: req.user._id })
    .select('-photos -liveSelfiePhoto')
    .lean();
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
    Interest.find({ userId: req.user._id }).lean(),
    User.find({ 'privacy.profileVisible': false }).select('_id').lean(),
  ]);

  const receivedInterests = myInterests.filter(
    (row) => row.direction === 'received' && row.status !== 'declined',
  );
  const receivedProfileIds = receivedInterests.map((row) => row.profileId).filter(Boolean);
  const receivedProfiles = receivedProfileIds.length
    ? await Profile.find({
        _id: { $in: receivedProfileIds },
        isDemoSeed: { $ne: true },
        onboardingCompleted: true,
      })
        .select('-liveSelfiePhoto')
        .lean()
    : [];
  const receivedProfileById = new Map(
    receivedProfiles.map((doc) => [String(doc._id), doc]),
  );

  const incomingLikes = [
    ...incomingShortlists.map((row) => ({ userId: row.userId, profileId: null, createdAt: row.createdAt })),
    ...receivedInterests
      .map((row) => {
        const senderDoc = receivedProfileById.get(String(row.profileId));
        if (!senderDoc?.userId) return null;
        return {
          userId: senderDoc.userId,
          profileId: senderDoc._id,
          createdAt: row.createdAt,
        };
      })
      .filter(Boolean),
  ].sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));

  const likerUserIds = Array.from(
    new Set(
      incomingLikes
        .map((row) => String(row.userId))
        .filter((id) => id !== String(req.user._id)),
    ),
  );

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

  const interestByProfileId = new Map();
  myInterests.forEach((intDoc) => {
    const pid = String(intDoc.profileId);
    const prev = interestByProfileId.get(pid);
    if (!prev || intDoc.status === 'accepted' || (intDoc.direction === 'sent' && prev.status !== 'accepted')) {
      interestByProfileId.set(pid, intDoc);
    }
  });

  // Reuse already-fetched receivedProfiles; only query shortlist-only userIds
  const profileByUserId = new Map(
    receivedProfiles.map((doc) => [String(doc.userId), doc]),
  );
  const missingUserIds = likerUserIds.filter((uid) => !profileByUserId.has(uid));
  const extraProfiles = missingUserIds.length
    ? await Profile.find({
        userId: { $in: missingUserIds },
        isDemoSeed: { $ne: true },
        onboardingCompleted: true,
      })
        .select('-liveSelfiePhoto')
        .lean()
    : [];
  for (const doc of extraProfiles) {
    profileByUserId.set(String(doc.userId), doc);
  }
  const likerProfiles = Array.from(profileByUserId.values());
  const privacyCtx = await loadPrivacyContext(likerProfiles, req.user);

  const enriched = [];
  const seenProfileIds = new Set();

  for (const likeRow of incomingLikes) {
    const uid = String(likeRow.userId);
    if (uid === String(req.user._id) || hiddenUserSet.has(uid)) continue;
    const doc = profileByUserId.get(uid);
    if (!doc) continue;
    const pid = String(doc._id);
    if (excludedProfileSet.has(pid) || seenProfileIds.has(pid)) continue;
    seenProfileIds.add(pid);

    const serialized = serializeCandidate(
      doc,
      userProfile,
      getCandidateSerializationOptions(doc, privacyCtx),
    );
    const likedBack = myShortlistSet.has(pid);
    const intDoc = interestByProfileId.get(pid);
    const interestStatus = intDoc
      ? intDoc.status === 'accepted'
        ? 'mutual'
        : intDoc.direction === 'sent'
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
      message: 'Removed from liked profiles',
      timestamp: new Date().toISOString(),
    });
  }

  const subscriptionSnapshot = await consumeDailyLike(req.user._id);
  await Shortlist.create({ userId: req.user._id, profileId });

  const targetProfile = await Profile.findById(profileId).select('userId').lean();
  const io = req.app.get('io');
  if (io && targetProfile?.userId && String(targetProfile.userId) !== String(req.user._id)) {
    io.to(`user:${String(targetProfile.userId)}`).emit('shortlist:received', {
      fromUserId: String(req.user._id),
      profileId: String(profileId),
    });
  }

  return res.status(201).json({
    success: true,
    data: {
      shortlisted: true,
      profileId,
      usage: subscriptionSnapshot.usage,
    },
    message: 'Added to liked profiles',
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

  const validDocs = accepted
    .filter((row) => row.profileId && !row.profileId.isDemoSeed)
    .map((row) => row.profileId);
  const privacyCtx = await loadPrivacyContext(validDocs, req.user, true);

  const seen = new Set();
  const items = [];
  for (const doc of validDocs) {
    const pid = String(doc._id);
    if (seen.has(pid)) continue;
    seen.add(pid);
    items.push(
      serializeCandidate(doc, userProfile, getCandidateSerializationOptions(doc, privacyCtx)),
    );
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
    .filter((r) => r.profileId && !r.profileId.isDemoSeed)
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
    .filter((r) => r.profileId && !r.profileId.isDemoSeed)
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

const requestPhotoAccess = asyncHandler(async (req, res) => {
  const [target, myProfile] = await Promise.all([
    Profile.findById(req.params.id),
    Profile.findOne({ userId: req.user._id }),
  ]);
  if (!target || target.isDemoSeed) {
    throw new ApiError(404, 'PROFILE_NOT_FOUND', 'Candidate profile not found');
  }
  if (target.userId && String(target.userId) === String(req.user._id)) {
    throw new ApiError(400, 'BAD_REQUEST', 'Cannot request photo access on your own profile');
  }

  const existing = (target.photoAccess || []).find(
    (entry) => String(entry.userId) === String(req.user._id),
  );
  if (existing) {
    if (existing.status === 'approved') {
      return res.status(200).json({
        success: true,
        data: { status: 'approved', profileId: String(target._id) },
        message: 'Photo access already approved',
        timestamp: new Date().toISOString(),
      });
    }
    if (existing.status === 'pending') {
      return res.status(200).json({
        success: true,
        data: { status: 'pending', profileId: String(target._id) },
        message: 'Photo access request already sent',
        timestamp: new Date().toISOString(),
      });
    }
    existing.status = 'pending';
    existing.requestedAt = new Date();
  } else {
    target.photoAccess = target.photoAccess || [];
    target.photoAccess.push({
      userId: req.user._id,
      status: 'pending',
      requestedAt: new Date(),
    });
  }

  await target.save();

  if (target.userId && myProfile) {
    await Notification.create({
      userId: target.userId,
      type: 'photo_request',
      title: 'Photo Access Request',
      body: `${myProfile.fullName || 'A Laventra member'} requested access to view your private photos.`,
      profileId: myProfile._id,
      read: false,
    }).catch(() => { });

    const io = req.app.get('io');
    if (io) {
      io.to(`user:${String(target.userId)}`).emit('profile:updated', {
        type: 'photo-request',
        profileId: String(myProfile._id),
      });
    }
  }

  res.status(201).json({
    success: true,
    data: { status: 'pending', profileId: String(target._id) },
    message: 'Photo access request sent!',
    timestamp: new Date().toISOString(),
  });
});

const getPhotoRequests = asyncHandler(async (req, res) => {
  const myProfile = await Profile.findOne({ userId: req.user._id }).lean();
  if (!myProfile) {
    return res.status(200).json({ success: true, data: [], timestamp: new Date().toISOString() });
  }
  const pendingEntries = (myProfile.photoAccess || []).filter((e) => e.status === 'pending');
  if (!pendingEntries.length) {
    return res.status(200).json({ success: true, data: [], timestamp: new Date().toISOString() });
  }

  const requesterUserIds = pendingEntries.map((e) => e.userId);
  const requesterProfiles = await Profile.find({
    userId: { $in: requesterUserIds },
    isDemoSeed: { $ne: true },
  });
  const privacyCtx = await loadPrivacyContext(requesterProfiles, req.user);
  const profileByUid = new Map(requesterProfiles.map((p) => [String(p.userId), p]));

  const items = pendingEntries
    .map((entry) => {
      const p = profileByUid.get(String(entry.userId));
      if (!p) return null;
      return {
        requesterUserId: String(entry.userId),
        requestedAt: entry.requestedAt,
        profile: serializeCandidate(p, myProfile, getCandidateSerializationOptions(p, privacyCtx)),
      };
    })
    .filter(Boolean);

  res.status(200).json({
    success: true,
    data: items,
    timestamp: new Date().toISOString(),
  });
});

const respondPhotoAccess = asyncHandler(async (req, res) => {
  const { requesterUserId, action } = req.body || {};
  if (!requesterUserId || !['approve', 'decline'].includes(action)) {
    throw new ApiError(400, 'BAD_REQUEST', 'requesterUserId and action (approve/decline) are required');
  }

  const myProfile = await Profile.findOne({ userId: req.user._id });
  if (!myProfile) {
    throw new ApiError(404, 'PROFILE_NOT_FOUND', 'Profile not found');
  }

  const entry = (myProfile.photoAccess || []).find(
    (item) => String(item.userId) === String(requesterUserId),
  );
  if (!entry) {
    throw new ApiError(404, 'REQUEST_NOT_FOUND', 'Photo request not found');
  }

  entry.status = action === 'approve' ? 'approved' : 'declined';
  await myProfile.save();

  if (action === 'approve') {
    await Notification.create({
      userId: requesterUserId,
      type: 'photo_request',
      title: 'Photo Access Approved!',
      body: `${myProfile.fullName || 'A member'} approved your request to view their photos.`,
      profileId: myProfile._id,
      read: false,
    }).catch(() => { });
  }

  const io = req.app.get('io');
  if (io) {
    io.to(`user:${String(requesterUserId)}`).emit('profile:updated', {
      type: 'photo-access-updated',
      profileId: String(myProfile._id),
      status: entry.status,
    });
  }

  res.status(200).json({
    success: true,
    data: { requesterUserId: String(requesterUserId), status: entry.status },
    message: action === 'approve' ? 'Photo access approved' : 'Photo access declined',
    timestamp: new Date().toISOString(),
  });
});

const getNearbyUsers = asyncHandler(async (req, res) => {
  const { snapshot } = await syncAndEvaluateSubscription(req.user._id);
  const overrides = await getAdminPlanLimitOverrides(snapshot.tier);
  const defaultMaxKmByTier = { free: 25, basic: 50, gold: 100, premium: 100 };
  const tierMaxKm = Number(overrides?.nearbyMaxKm || defaultMaxKmByTier[snapshot.tier] || 100);

  const requestedKm = Number(req.query.distanceKm || req.query.radiusKm || 25);
  const allowedDistances = [5, 10, 25, 50, 100];
  const validKm = allowedDistances.includes(requestedKm) ? requestedKm : 25;
  const effectiveMaxKm = Math.min(validKm, tierMaxKm);

  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));
  const skip = (page - 1) * limit;

  const myProfile = await Profile.findOne({ userId: req.user._id }).lean();
  let centerCoords = null;

  const qLat = req.query.lat !== undefined ? Number(req.query.lat) : null;
  const qLng = req.query.lng !== undefined ? Number(req.query.lng) : null;
  if (
    qLat !== null &&
    qLng !== null &&
    Number.isFinite(qLat) &&
    Number.isFinite(qLng) &&
    qLat >= -90 &&
    qLat <= 90 &&
    qLng >= -180 &&
    qLng <= 180 &&
    !(qLat === 0 && qLng === 0)
  ) {
    centerCoords = [qLng, qLat];
  } else if (
    Array.isArray(myProfile?.location?.coordinates) &&
    myProfile.location.coordinates.length === 2 &&
    !(myProfile.location.coordinates[0] === 0 && myProfile.location.coordinates[1] === 0)
  ) {
    centerCoords = myProfile.location.coordinates;
  } else if (req.query.city || myProfile?.city) {
    const resolved = resolveCityCoordinates(req.query.city || myProfile?.city);
    if (resolved) {
      centerCoords = resolved;
    }
  }

  if (!centerCoords) {
    return res.status(200).json({
      success: true,
      data: {
        items: [],
        total: 0,
        page,
        limit,
        totalPages: 1,
        radiusKm: effectiveMaxKm,
        tierMaxKm,
        requiresLocation: true,
      },
      timestamp: new Date().toISOString(),
    });
  }

  const [excluded, blockedMeProfiles, shortlistedRows, hiddenOrSuspendedUsers] = await Promise.all([
    SkipBlock.find({ userId: req.user._id, action: { $in: ['skip', 'block'] } }).select('profileId').lean(),
    myProfile
      ? SkipBlock.find({ profileId: myProfile._id, action: 'block' }).select('userId').lean()
      : Promise.resolve([]),
    Shortlist.find({ userId: req.user._id }).select('profileId').lean(),
    User.find({ $or: [{ 'privacy.profileVisible': false }, { isSuspended: true }] }).select('_id').lean(),
  ]);

  const excludedProfileIds = excluded.map((e) => e.profileId);
  const excludedUserIds = [
    req.user._id,
    ...hiddenOrSuspendedUsers.map((u) => u._id),
    ...blockedMeProfiles.map((b) => b.userId),
  ];
  const shortlistedSet = new Set(shortlistedRows.map((s) => String(s.profileId)));

  const matchQuery = {
    isDemoSeed: { $ne: true },
    locationVisible: { $ne: false },
    'privacySettings.profileVisibility': { $ne: 'Private' },
    userId: { $nin: excludedUserIds },
    _id: { $nin: excludedProfileIds },
    'location.coordinates': { $exists: true, $ne: [0, 0] },
  };

  if (myProfile?.gender) {
    matchQuery.gender = myProfile.gender === 'Male' ? 'Female' : 'Male';
  }

  const now = new Date();
  const pipeline = [
    {
      $geoNear: {
        near: { type: 'Point', coordinates: centerCoords },
        distanceField: 'distanceMeters',
        maxDistance: effectiveMaxKm * 1000,
        spherical: true,
        query: matchQuery,
      },
    },
    {
      $addFields: {
        isBoostActive: {
          $cond: [{ $gt: ['$boostedUntil', now] }, 1, 0],
        },
      },
    },
    {
      $sort: {
        isBoostActive: -1,
        distanceMeters: 1,
        _id: 1,
      },
    },
    {
      $facet: {
        metadata: [{ $count: 'total' }],
        data: [{ $skip: skip }, { $limit: limit }],
      },
    },
  ];

  const aggResult = await Profile.aggregate(pipeline);
  const total = aggResult?.[0]?.metadata?.[0]?.total || 0;
  const docs = aggResult?.[0]?.data || [];

  const privacyCtx = await loadPrivacyContext(docs, req.user);
  const items = docs.map((doc) => {
    const serialized = serializeCandidate(doc, myProfile, getCandidateSerializationOptions(doc, privacyCtx));
    // Never expose exact lat/lng to other users; return rounded KM only
    delete serialized.location;
    const km = Math.max(1, Math.round((doc.distanceMeters || 0) / 1000));
    return {
      ...serialized,
      distanceKm: km,
      distanceLabel: `${km} KM away`,
      isBoosted: Boolean(doc.boostedUntil && new Date(doc.boostedUntil) > now),
      shortlisted: shortlistedSet.has(String(doc._id)),
    };
  });

  res.status(200).json({
    success: true,
    data: {
      items,
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
      radiusKm: effectiveMaxKm,
      requestedRadiusKm: validKm,
      tierMaxKm,
    },
    timestamp: new Date().toISOString(),
  });
});

export {
  getDiscoverFeed,
  searchProfiles,
  getNearbyUsers,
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
  requestPhotoAccess,
  getPhotoRequests,
  respondPhotoAccess,
};