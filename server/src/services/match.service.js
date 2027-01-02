const Interest = require('../models/Interest.model');
const User = require('../models/User.model');

function heightToInches(height) {
  const m = String(height || '').match(/(\d+)'(\d+)/);
  if (!m) return 66;
  return Number(m[1]) * 12 + Number(m[2]);
}

function formatRelativeActive(lastActiveAt, fallback) {
  if (!lastActiveAt) return fallback || 'Active recently';
  const ts = new Date(lastActiveAt).getTime();
  if (Number.isNaN(ts)) return fallback || 'Active recently';
  const diffMin = Math.max(0, Math.floor((Date.now() - ts) / 60000));
  if (diffMin < 1) return 'Active just now';
  if (diffMin < 60) return `Active ${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `Active ${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  if (diffDays === 1) return 'Active yesterday';
  if (diffDays < 7) return `Active ${diffDays}d ago`;
  return fallback || 'Active recently';
}

function calculateAgeFromDob(dob) {
  if (!dob) return 25;
  let iso = dob;
  if (/^\d{2}-\d{2}-\d{4}$/.test(String(dob))) {
    const [dd, mm, yyyy] = String(dob).split('-');
    iso = `${yyyy}-${mm}-${dd}`;
  }
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return 25;
  const now = new Date();
  let age = now.getFullYear() - parsed.getFullYear();
  const m = now.getMonth() - parsed.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < parsed.getDate())) age -= 1;
  return Math.max(18, age);
}

function calculateMatchPercentage(candidate, userProfile) {
  let score = 58;
  if (!userProfile) return score;

  if (
    userProfile.partnerReligion &&
    userProfile.partnerReligion !== 'Any' &&
    userProfile.partnerReligion === candidate.religion
  ) {
    score += 10;
  } else if (userProfile.religion && userProfile.religion === candidate.religion) {
    score += 6;
  }

  if (
    userProfile.partnerCity &&
    candidate.city &&
    candidate.city.toLowerCase().includes(userProfile.partnerCity.trim().toLowerCase())
  ) {
    score += 9;
  } else if (
    userProfile.city &&
    candidate.city &&
    candidate.city.toLowerCase() === userProfile.city.trim().toLowerCase()
  ) {
    score += 6;
  }

  if (
    typeof userProfile.partnerAgeMin === 'number' &&
    typeof userProfile.partnerAgeMax === 'number' &&
    candidate.age >= userProfile.partnerAgeMin &&
    candidate.age <= userProfile.partnerAgeMax
  ) {
    score += 8;
  }

  // Shared interests / hobbies boost
  const myInts = new Set(
    [...(userProfile.interests || []), ...(userProfile.hobbies || [])]
      .map((s) => String(s).trim().toLowerCase())
      .filter(Boolean),
  );
  const candInts = [...(candidate.interests || []), ...(candidate.hobbies || [])]
    .map((s) => String(s).trim().toLowerCase())
    .filter(Boolean);
  const sharedCount = candInts.filter((i) => myInts.has(i)).length;
  score += Math.min(10, sharedCount * 3);

  // Lifestyle alignment
  if (userProfile.diet && candidate.diet && userProfile.diet === candidate.diet) score += 3;
  if (userProfile.smoking && candidate.smoking && userProfile.smoking === candidate.smoking) score += 2;
  if (userProfile.drinking && candidate.drinking && userProfile.drinking === candidate.drinking) score += 2;
  if (
    userProfile.relationshipGoal &&
    candidate.relationshipGoal &&
    userProfile.relationshipGoal === candidate.relationshipGoal
  ) {
    score += 5;
  }

  if (candidate.verificationStatus === 'verified') {
    score += 4;
  }

  return Math.min(99, Math.max(58, score));
}

async function loadPrivacyContext(docs = [], viewerUser = null, forceMutual = false) {
  const validDocs = (docs || []).filter(Boolean);
  const viewerUserId = viewerUser?._id ? String(viewerUser._id) : null;
  const viewerTier = String(viewerUser?.subscriptionTier || 'free').toLowerCase();

  const ownerUserIds = Array.from(
    new Set(validDocs.map((d) => (d.userId ? String(d.userId) : null)).filter(Boolean)),
  );
  const profileIds = validDocs.map((d) => d._id).filter(Boolean);

  const [owners, acceptedRows] = await Promise.all([
    ownerUserIds.length
      ? User.find({ _id: { $in: ownerUserIds } }).select('privacy phone dialCode').lean()
      : Promise.resolve([]),
    !forceMutual && viewerUserId && profileIds.length
      ? Interest.find({
          userId: viewerUserId,
          profileId: { $in: profileIds },
          status: 'accepted',
        })
          .select('profileId')
          .lean()
      : Promise.resolve([]),
  ]);

  const ownerMap = new Map(owners.map((u) => [String(u._id), u]));
  const mutualSet = new Set(acceptedRows.map((r) => String(r.profileId)));

  return {
    viewerUserId,
    viewerTier,
    forceMutual,
    ownerMap,
    mutualSet,
  };
}

function getCandidateSerializationOptions(doc, privacyCtx = null) {
  if (!privacyCtx || !doc) return {};
  const pid = String(doc._id);
  const ownerUser = doc.userId ? privacyCtx.ownerMap?.get(String(doc.userId)) : null;
  const isMutualMatch = Boolean(privacyCtx.forceMutual || privacyCtx.mutualSet?.has(pid));
  return {
    ownerUser,
    viewerUserId: privacyCtx.viewerUserId,
    viewerTier: privacyCtx.viewerTier,
    isMutualMatch,
  };
}

function serializeCandidate(doc, userProfile, options = {}) {
  const {
    ownerUser = null,
    viewerUserId = null,
    viewerTier = 'free',
    isMutualMatch = false,
  } = options;

  const isOwnProfile = Boolean(viewerUserId && doc.userId && String(doc.userId) === String(viewerUserId));
  const photoPrivacy = ownerUser?.privacy?.photoPrivacy || 'everyone';
  const photoAccessEntry = viewerUserId
    ? (doc.photoAccess || []).find((a) => String(a.userId) === String(viewerUserId))
    : null;

  let photosLocked = false;
  if (!isOwnProfile) {
    if (photoPrivacy === 'matches_only') {
      photosLocked = !isMutualMatch;
    } else if (photoPrivacy === 'on_request') {
      photosLocked = photoAccessEntry?.status !== 'approved';
    }
  }

  const hidePhoneNumber = ownerUser?.privacy?.hidePhoneNumber ?? true;
  const canViewPhoneOnPlan = ['basic', 'silver', 'gold', 'premium'].includes(String(viewerTier).toLowerCase());
  const phoneVisible = Boolean(
    isOwnProfile ||
      hidePhoneNumber === false ||
      (isMutualMatch && canViewPhoneOnPlan),
  );
  const rawPhone = doc.phone || (ownerUser?.phone ? `${ownerUser.dialCode || '+91'} ${ownerUser.phone}` : '');

  const showIncome = doc.privacySettings?.showIncome ?? false;
  const showRelationshipGoal =
    doc.showRelationshipGoal !== false && doc.privacySettings?.showRelationshipGoal !== false;
  const isBoosted = Boolean(doc.boostedUntil && new Date(doc.boostedUntil).getTime() > Date.now());

  return {
    id: String(doc._id),
    seedKey: doc.seedKey || undefined,
    name: doc.fullName,
    gender: doc.gender,
    age: doc.age,
    religion: doc.religion,
    community: doc.community,
    motherTongue: doc.motherTongue,
    languages: doc.languages || [],
    manglik: doc.manglik,
    city: doc.city,
    state: doc.state || '',
    country: doc.country || 'India',
    profession: doc.profession,
    companyOrUnit: doc.companyOrUnit || '',
    education: doc.education,
    ...(isOwnProfile || showIncome ? { annualIncome: doc.annualIncome } : {}),
    height: doc.height,
    heightInches: doc.heightInches || heightToInches(doc.height),
    maritalStatus: doc.maritalStatus,
    relationshipGoal: isOwnProfile || showRelationshipGoal ? doc.relationshipGoal || '' : '',
    ...(isOwnProfile ? { showRelationshipGoal } : {}),
    familyType: doc.familyType,
    familyStatus: doc.familyStatus,
    siblings: doc.siblings,
    diet: doc.diet,
    smoking: doc.smoking,
    drinking: doc.drinking,
    hobbies: doc.hobbies || [],
    interests: doc.interests || doc.hobbies || [],
    bio: doc.aboutMe,
    partnerSummary: doc.partnerSummary || '',
    verified: doc.verificationStatus === 'verified',
    online: Boolean(doc.online),
    lastActive: doc.online
      ? 'Online now'
      : formatRelativeActive(doc.lastActiveAt, doc.lastActive),
    isBoosted,
    photos: photosLocked ? [] : doc.photos || [],
    photosLocked,
    photoPrivacy,
    photoRequestStatus:
      photoAccessEntry?.status || (photosLocked ? 'none' : 'approved'),
    hidePhoneNumber,
    phoneVisible,
    ...(phoneVisible && rawPhone ? { phone: rawPhone } : {}),
    accentColor: doc.accentColor || '#7B2A6B',
    profileCreatedFor: doc.profileFor,
    matchPercentage: calculateMatchPercentage(doc, userProfile),
  };
}

module.exports = {
  heightToInches,
  calculateAgeFromDob,
  calculateMatchPercentage,
  loadPrivacyContext,
  getCandidateSerializationOptions,
  serializeCandidate,
};
