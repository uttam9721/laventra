const { ApiError } = require('../middlewares/error.middleware');
const { TIER_RANK } = require('./subscription.service');

const escapeRegex = (value) =>
  String(value || '')
    .slice(0, 80)
    .replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Lightweight city coordinate lookup for distance-based filtering across major Indian cities
const CITY_COORDINATES = {
  delhi: [77.209, 28.6139],
  'new delhi': [77.209, 28.6139],
  noida: [77.391, 28.5355],
  gurugram: [77.0266, 28.4595],
  gurgaon: [77.0266, 28.4595],
  faridabad: [77.3178, 28.4089],
  ghaziabad: [77.4538, 28.6692],
  mumbai: [72.8777, 19.076],
  'navi mumbai': [73.0297, 19.033],
  thane: [72.9781, 19.2183],
  pune: [73.8567, 18.5204],
  bengaluru: [77.5946, 12.9716],
  bangalore: [77.5946, 12.9716],
  hyderabad: [78.4867, 17.385],
  chennai: [80.2707, 13.0827],
  kolkata: [88.3639, 22.5726],
  chandigarh: [76.7794, 30.7333],
  mohali: [76.7179, 30.7046],
  panchkula: [76.8606, 30.6942],
  jaipur: [75.7873, 26.9124],
  ahmedabad: [72.5714, 23.0225],
  surat: [72.8311, 21.1702],
  lucknow: [80.9462, 26.8467],
  kanpur: [80.3319, 26.4499],
  indore: [75.8577, 22.7196],
  bhopal: [77.4126, 23.2599],
  patna: [85.1376, 25.5941],
  kochi: [76.2673, 9.9312],
  thiruvananthapuram: [76.9366, 8.5241],
  bhubaneswar: [85.8245, 20.2961],
  guwahati: [91.7362, 26.1445],
  dehradun: [78.0322, 30.3165],
  amritsar: [74.8723, 31.634],
  ludhiana: [75.8573, 30.901],
  jalandhar: [75.5762, 31.326],
  udaipur: [73.7125, 24.5854],
  nagpur: [79.0882, 21.1458],
  visakhapatnam: [83.2185, 17.6868],
  vadodara: [73.1812, 22.3072],
};

function resolveCityCoordinates(city) {
  const key = String(city || '').trim().toLowerCase();
  if (!key) return null;
  if (CITY_COORDINATES[key]) return CITY_COORDINATES[key];
  const matched = Object.keys(CITY_COORDINATES).find((c) => key.includes(c) || c.includes(key));
  return matched ? CITY_COORDINATES[matched] : null;
}

function parseAnnualIncomeMinLpa(raw) {
  if (typeof raw === 'number' && Number.isFinite(raw)) return Math.max(0, raw);
  const str = String(raw || '').replace(/,/g, '');
  const match = str.match(/(\d+(?:\.\d+)?)/);
  if (!match) return null;
  const num = Number(match[1]);
  return Number.isFinite(num) ? num : null;
}

function parseCsvOrArray(val, maxItems = 15) {
  if (!val) return [];
  const arr = Array.isArray(val) ? val : String(val).split(',');
  return arr
    .map((s) => String(s || '').trim())
    .filter((s) => s.length > 0 && s.toLowerCase() !== 'all' && s.toLowerCase() !== 'any')
    .slice(0, maxItems);
}

const FILTER_TIER_MAP = {
  // Basic (₹49)
  heightMinInches: 'basic',
  heightMaxInches: 'basic',
  education: 'basic',
  educationLevel: 'basic',
  profession: 'basic',
  occupation: 'basic',
  relationshipGoal: 'basic',
  maritalStatus: 'basic',
  languages: 'basic',
  hasPhoto: 'basic',
  recentlyActive: 'basic',
  // Gold (₹99)
  incomeMinLpa: 'gold',
  incomeMaxLpa: 'gold',
  religion: 'gold',
  diet: 'gold',
  smoking: 'gold',
  drinking: 'gold',
  verifiedOnly: 'gold',
  distanceKm: 'gold',
  interests: 'gold',
  hobbies: 'gold',
  // Premium (₹149)
  recentlyJoined: 'premium',
  mostActive: 'premium',
  likedMeOnly: 'premium',
  mutualInterestsOnly: 'premium',
  minCompatibility: 'premium',
};

function isFilterPresent(key, val) {
  if (val === undefined || val === null) return false;
  const str = String(val).trim();
  if (!str || str === 'false' || str.toLowerCase() === 'all' || str.toLowerCase() === 'any') {
    return false;
  }
  if (key === 'ageMin' || key === 'ageMax') return false; // Free tier
  return true;
}

/**
 * Validates filter payload against the user's actual subscription tier and
 * builds a MongoDB query + sort specification.
 */
function buildAdvancedProfileQuery({
  queryParams = {},
  userTier = 'free',
  reqUserId,
  userProfile = null,
  excludedProfileIds = [],
  hiddenUserIds = [],
  likedMeUserIds = null,
}) {
  const rank = TIER_RANK[userTier] ?? 0;

  // Enforce plan-based filter access on the server
  const lockedUsed = [];
  let highestRequiredTier = 'free';
  for (const [paramKey, requiredTier] of Object.entries(FILTER_TIER_MAP)) {
    if (isFilterPresent(paramKey, queryParams[paramKey])) {
      if (rank < TIER_RANK[requiredTier]) {
        lockedUsed.push(paramKey);
        if (TIER_RANK[requiredTier] > TIER_RANK[highestRequiredTier]) {
          highestRequiredTier = requiredTier;
        }
      }
    }
  }

  if (lockedUsed.length > 0) {
    throw new ApiError(
      403,
      'PLAN_UPGRADE_REQUIRED',
      `Some selected filters (${lockedUsed.join(', ')}) require the ${highestRequiredTier.toUpperCase()} plan.`,
      undefined,
      {
        feature: 'advancedFilters',
        lockedFilters: lockedUsed,
        requiredPlan: highestRequiredTier,
      },
    );
  }

  // Gender preference (respect user's explicit filter or profile discovery preference)
  const defaultGender = userProfile?.gender === 'Female' ? 'Male' : 'Female';
  const requestedGender = String(queryParams.gender || '').trim();
  const genderFilter =
    requestedGender === 'Male' || requestedGender === 'Female'
      ? requestedGender
      : requestedGender.toLowerCase() === 'all'
        ? null
        : defaultGender;

  const mongoFilter = {
    _id: { $nin: excludedProfileIds },
    userId: { $nin: [reqUserId, ...hiddenUserIds] },
    isDemoSeed: { $ne: true },
    onboardingCompleted: true,
    'privacySettings.profileVisibility': { $ne: 'Private' },
  };

  if (genderFilter) {
    mongoFilter.gender = genderFilter;
  }

  // --- FREE TIER FILTERS ---
  const ageMin = Number(queryParams.ageMin);
  const ageMax = Number(queryParams.ageMax);
  if (Number.isFinite(ageMin) || Number.isFinite(ageMax)) {
    mongoFilter.age = {};
    if (Number.isFinite(ageMin)) mongoFilter.age.$gte = Math.max(18, Math.min(90, ageMin));
    if (Number.isFinite(ageMax)) mongoFilter.age.$lte = Math.max(18, Math.min(90, ageMax));
  }

  if (queryParams.city && String(queryParams.city).trim()) {
    mongoFilter.city = new RegExp(escapeRegex(String(queryParams.city).trim()), 'i');
  }
  if (queryParams.state && String(queryParams.state).trim()) {
    mongoFilter.state = new RegExp(escapeRegex(String(queryParams.state).trim()), 'i');
  }
  if (queryParams.country && String(queryParams.country).trim()) {
    mongoFilter.country = new RegExp(escapeRegex(String(queryParams.country).trim()), 'i');
  }

  const andConditions = [];

  if (queryParams.query && String(queryParams.query).trim()) {
    const rx = new RegExp(escapeRegex(String(queryParams.query).trim()), 'i');
    andConditions.push({
      $or: [
        { fullName: rx },
        { city: rx },
        { state: rx },
        { profession: rx },
        { education: rx },
        { aboutMe: rx },
      ],
    });
  }

  if (queryParams.religion && queryParams.religion !== 'All') {
    mongoFilter.religion = String(queryParams.religion).trim();
  }

  // --- BASIC TIER FILTERS (₹49) ---
  if (rank >= TIER_RANK.basic) {
    const hMin = Number(queryParams.heightMinInches);
    const hMax = Number(queryParams.heightMaxInches);
    if (Number.isFinite(hMin) || Number.isFinite(hMax)) {
      mongoFilter.heightInches = {};
      if (Number.isFinite(hMin)) mongoFilter.heightInches.$gte = Math.max(48, Math.min(96, hMin));
      if (Number.isFinite(hMax)) mongoFilter.heightInches.$lte = Math.max(48, Math.min(96, hMax));
    }

    const eduList = parseCsvOrArray(queryParams.education || queryParams.educationLevel);
    if (eduList.length === 1) {
      mongoFilter.education = new RegExp(escapeRegex(eduList[0]), 'i');
    } else if (eduList.length > 1) {
      mongoFilter.education = { $in: eduList.map((e) => new RegExp(escapeRegex(e), 'i')) };
    }

    const profList = parseCsvOrArray(queryParams.profession || queryParams.occupation);
    if (profList.length === 1) {
      mongoFilter.profession = new RegExp(escapeRegex(profList[0]), 'i');
    } else if (profList.length > 1) {
      mongoFilter.profession = { $in: profList.map((p) => new RegExp(escapeRegex(p), 'i')) };
    }

    if (queryParams.maritalStatus && queryParams.maritalStatus !== 'All') {
      mongoFilter.maritalStatus = String(queryParams.maritalStatus).trim();
    }

    if (queryParams.relationshipGoal && queryParams.relationshipGoal !== 'All') {
      const rawGoal = String(queryParams.relationshipGoal).trim();
      const GOAL_FILTER_ALIASES = {
        'Long Term Relationship': ['Long Term Relationship', 'A long-term relationship', 'Long-term, open to short'],
        'Short Term Dating': ['Short Term Dating', 'Short-term, open to long', 'Something casual'],
        Friendship: ['Friendship', 'New friends'],
        Marriage: ['Marriage', 'A long-term relationship'],
        'Not Sure': ['Not Sure', 'Still figuring it out'],
      };
      const matchedGoals = GOAL_FILTER_ALIASES[rawGoal];
      mongoFilter.relationshipGoal = matchedGoals ? { $in: matchedGoals } : rawGoal;
    }

    const langList = parseCsvOrArray(queryParams.languages);
    if (langList.length > 0) {
      const langRegexes = langList.map((l) => new RegExp(`^${escapeRegex(l)}$`, 'i'));
      andConditions.push({
        $or: [
          { languages: { $in: langRegexes } },
          { motherTongue: { $in: langRegexes } },
        ],
      });
    }

    if (String(queryParams.hasPhoto) === 'true') {
      mongoFilter['photos.0'] = { $exists: true };
    }

    if (String(queryParams.recentlyActive) === 'true') {
      const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
      andConditions.push({
        $or: [
          { online: true },
          { lastActiveAt: { $gte: sevenDaysAgo } },
        ],
      });
    }
  }

  // --- GOLD TIER FILTERS (₹99) ---
  if (rank >= TIER_RANK.gold) {
    if (queryParams.diet && queryParams.diet !== 'All') {
      mongoFilter.diet = String(queryParams.diet).trim();
    }
    if (queryParams.smoking && queryParams.smoking !== 'All') {
      mongoFilter.smoking = String(queryParams.smoking).trim();
    }
    if (queryParams.drinking && queryParams.drinking !== 'All') {
      mongoFilter.drinking = String(queryParams.drinking).trim();
    }
    if (String(queryParams.verifiedOnly) === 'true') {
      mongoFilter.verificationStatus = 'verified';
    }

    const incMin = Number(queryParams.incomeMinLpa);
    const incMax = Number(queryParams.incomeMaxLpa);
    if (Number.isFinite(incMin) || Number.isFinite(incMax)) {
      const incomeCond = {};
      if (Number.isFinite(incMin)) incomeCond.$gte = Math.max(0, incMin);
      if (Number.isFinite(incMax)) incomeCond.$lte = Math.max(0, incMax);
      andConditions.push({
        annualIncomeMinLpa: incomeCond,
        'privacySettings.showIncome': { $ne: false },
      });
    }

    const interestList = parseCsvOrArray(queryParams.interests || queryParams.hobbies);
    if (interestList.length > 0) {
      const intRegexes = interestList.map((i) => new RegExp(escapeRegex(i), 'i'));
      andConditions.push({
        $or: [
          { interests: { $in: intRegexes } },
          { hobbies: { $in: intRegexes } },
        ],
      });
    }

    const distKm = Number(queryParams.distanceKm);
    if (Number.isFinite(distKm) && distKm > 0) {
      const centerCoords =
        resolveCityCoordinates(queryParams.city) ||
        resolveCityCoordinates(userProfile?.city) ||
        (Array.isArray(userProfile?.location?.coordinates) &&
        userProfile.location.coordinates.length === 2
          ? userProfile.location.coordinates
          : null);
      if (centerCoords) {
        mongoFilter.location = {
          $geoWithin: {
            $centerSphere: [centerCoords, Math.min(2000, distKm) / 6378.1],
          },
        };
      }
    }
  }

  // --- PREMIUM TIER FILTERS (₹149) ---
  if (rank >= TIER_RANK.premium) {
    if (String(queryParams.recentlyJoined) === 'true') {
      const fourteenDaysAgo = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000);
      mongoFilter.createdAt = { $gte: fourteenDaysAgo };
    }

    if (String(queryParams.likedMeOnly) === 'true' && Array.isArray(likedMeUserIds)) {
      andConditions.push({ userId: { $in: likedMeUserIds } });
    }

    if (String(queryParams.mutualInterestsOnly) === 'true' && userProfile) {
      const myInterests = Array.from(
        new Set([...(userProfile.interests || []), ...(userProfile.hobbies || [])].filter(Boolean)),
      );
      if (myInterests.length > 0) {
        const myRegexes = myInterests.slice(0, 15).map((i) => new RegExp(escapeRegex(i), 'i'));
        andConditions.push({
          $or: [
            { interests: { $in: myRegexes } },
            { hobbies: { $in: myRegexes } },
          ],
        });
      }
    }
  }

  if (andConditions.length > 0) {
    mongoFilter.$and = andConditions;
  }

  // Sorting (Priority Visibility + Boosted profiles always surfaced first, then stable tie-breaker)
  const sortBy = String(queryParams.sortBy || 'recommended').toLowerCase();
  const mongoSort =
    sortBy === 'newest'
      ? { boostedUntil: -1, createdAt: -1, _id: -1 }
      : sortBy === 'active' || String(queryParams.mostActive) === 'true'
        ? { boostedUntil: -1, online: -1, lastActiveAt: -1, _id: -1 }
        : { boostedUntil: -1, lastActiveAt: -1, createdAt: -1, _id: -1 };

  return { mongoFilter, mongoSort };
}

const SEARCH_PROJECTION = {
  userId: 1,
  fullName: 1,
  gender: 1,
  age: 1,
  religion: 1,
  community: 1,
  motherTongue: 1,
  languages: 1,
  manglik: 1,
  city: 1,
  state: 1,
  country: 1,
  profession: 1,
  companyOrUnit: 1,
  education: 1,
  annualIncome: 1,
  annualIncomeMinLpa: 1,
  height: 1,
  heightInches: 1,
  maritalStatus: 1,
  relationshipGoal: 1,
  showRelationshipGoal: 1,
  familyType: 1,
  familyStatus: 1,
  siblings: 1,
  diet: 1,
  smoking: 1,
  drinking: 1,
  hobbies: 1,
  interests: 1,
  aboutMe: 1,
  partnerSummary: 1,
  verificationStatus: 1,
  online: 1,
  lastActive: 1,
  lastActiveAt: 1,
  boostedUntil: 1,
  subscriptionTier: 1,
  photos: { $slice: 1 },
  photoAccess: 1,
  privacySettings: 1,
  accentColor: 1,
  profileFor: 1,
  createdAt: 1,
};

module.exports = {
  resolveCityCoordinates,
  parseAnnualIncomeMinLpa,
  buildAdvancedProfileQuery,
  SEARCH_PROJECTION,
};
