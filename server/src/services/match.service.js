const Interest = require('../models/Interest.model');
const User = require('../models/User.model');

function heightToInches(height) {
  const m = String(height || '').match(/(\d+)'(\d+)/);
  if (!m) return 66;
  return Number(m[1]) * 12 + Number(m[2]);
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
  let score = 62;
  if (!userProfile) return score;

  if (
    userProfile.partnerReligion &&
    userProfile.partnerReligion !== 'Any' &&
    userProfile.partnerReligion === candidate.religion
  ) {
    score += 14;
  } else if (userProfile.religion && userProfile.religion === candidate.religion) {
    score += 10;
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

  if (candidate.verificationStatus === 'verified') {
    score += 4;
  }

  return Math.min(98, Math.max(60, score));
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
  const canViewPhoneOnPlan = ['silver', 'gold', 'premium'].includes(String(viewerTier).toLowerCase());
  const phoneVisible = Boolean(
    isOwnProfile ||
      hidePhoneNumber === false ||
      (isMutualMatch && canViewPhoneOnPlan),
  );
  const rawPhone = doc.phone || (ownerUser?.phone ? `${ownerUser.dialCode || '+91'} ${ownerUser.phone}` : '');

  return {
    id: String(doc._id),
    seedKey: doc.seedKey || undefined,
    name: doc.fullName,
    gender: doc.gender,
    age: doc.age,
    religion: doc.religion,
    community: doc.community,
    motherTongue: doc.motherTongue,
    manglik: doc.manglik,
    city: doc.city,
    state: doc.state || '',
    profession: doc.profession,
    companyOrUnit: doc.companyOrUnit || '',
    education: doc.education,
    annualIncome: doc.annualIncome,
    height: doc.height,
    heightInches: doc.heightInches || heightToInches(doc.height),
    maritalStatus: doc.maritalStatus,
    familyType: doc.familyType,
    familyStatus: doc.familyStatus,
    siblings: doc.siblings,
    diet: doc.diet,
    smoking: doc.smoking,
    drinking: doc.drinking,
    hobbies: doc.hobbies || [],
    bio: doc.aboutMe,
    partnerSummary: doc.partnerSummary || '',
    verified: doc.verificationStatus === 'verified',
    online: Boolean(doc.online),
    lastActive: doc.lastActive || 'Active recently',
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
