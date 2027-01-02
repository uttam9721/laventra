const { z } = require('zod');
const { asyncHandler, ApiError } = require('../middlewares/error.middleware');
const AdminConfig = require('../models/AdminConfig.model');
const LaunchLocation = require('../models/LaunchLocation.model');
const Profile = require('../models/Profile.model');
const Waitlist = require('../models/Waitlist.model');
const {
  distanceToHpBoundaryKm,
  ensureLaunchLocationsSeeded,
  slugifyCityId,
  validateAndResolveLaunchLocation,
} = require('../services/geoLaunch.service');

const waitlistSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required').max(100),
  email: z.string().trim().email('Enter a valid email address').max(160),
  state: z.string().trim().min(2, 'State is required').max(80),
  city: z.string().trim().min(2, 'City is required').max(80),
});

const getAvailableLocations = asyncHandler(async (_req, res) => {
  await ensureLaunchLocationsSeeded();
  const [locations, cfg] = await Promise.all([
    LaunchLocation.find({ isActive: true }).sort({ stateName: 1, cityName: 1 }).lean(),
    AdminConfig.findOne({ key: 'default' }).select('settings.locationRestrictionEnabled').lean(),
  ]);
  const locationRestrictionEnabled = cfg?.settings?.locationRestrictionEnabled !== false;

  const statesMap = new Map();
  for (const loc of locations) {
    if (!statesMap.has(loc.stateCode)) {
      statesMap.set(loc.stateCode, {
        stateName: loc.stateName,
        stateCode: loc.stateCode,
        stateAliases: loc.stateAliases || [],
        cities: [],
      });
    }
    statesMap.get(loc.stateCode).cities.push({
      id: String(loc._id),
      cityName: loc.cityName,
      cityId: loc.cityId,
      cityAliases: loc.cityAliases || [],
      category: loc.category,
      latitude: loc.latitude,
      longitude: loc.longitude,
      distanceFromHpKm: loc.distanceFromHpKm,
    });
  }

  res.status(200).json({
    success: true,
    data: {
      country: 'India',
      locationRestrictionEnabled,
      totalStates: statesMap.size,
      totalCities: locations.length,
      states: Array.from(statesMap.values()),
    },
    timestamp: new Date().toISOString(),
  });
});

const getActiveStates = asyncHandler(async (_req, res) => {
  await ensureLaunchLocationsSeeded();
  const rows = await LaunchLocation.aggregate([
    { $match: { isActive: true } },
    {
      $group: {
        _id: '$stateCode',
        stateName: { $first: '$stateName' },
        stateCode: { $first: '$stateCode' },
        cityCount: { $sum: 1 },
      },
    },
    { $sort: { stateName: 1 } },
  ]);

  res.status(200).json({
    success: true,
    data: rows.map((r) => ({
      stateName: r.stateName,
      stateCode: r.stateCode,
      cityCount: r.cityCount,
    })),
    timestamp: new Date().toISOString(),
  });
});

const getCitiesByState = asyncHandler(async (req, res) => {
  await ensureLaunchLocationsSeeded();
  const raw = decodeURIComponent(String(req.params.stateCode || '')).trim();
  if (!raw) {
    throw new ApiError(400, 'BAD_REQUEST', 'stateCode is required');
  }

  const rx = new RegExp(`^${raw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');
  const cities = await LaunchLocation.find({
    isActive: true,
    $or: [{ stateCode: raw.toUpperCase() }, { stateName: rx }, { stateAliases: rx }],
  })
    .sort({ cityName: 1 })
    .lean();

  res.status(200).json({
    success: true,
    data: cities.map((c) => ({
      id: String(c._id),
      cityName: c.cityName,
      cityId: c.cityId,
      cityAliases: c.cityAliases || [],
      stateName: c.stateName,
      stateCode: c.stateCode,
      category: c.category,
      distanceFromHpKm: c.distanceFromHpKm,
    })),
    timestamp: new Date().toISOString(),
  });
});

const validateLocation = asyncHandler(async (req, res) => {
  const { state, city, country = 'India' } = req.body || {};
  const cfg = await AdminConfig.findOne({ key: 'default' })
    .select('settings.locationRestrictionEnabled')
    .lean();
  if (cfg?.settings?.locationRestrictionEnabled === false) {
    return res.status(200).json({
      success: true,
      data: {
        valid: true,
        locationRestrictionEnabled: false,
        canonicalState: String(state || '').trim(),
        canonicalCity: String(city || '').trim(),
      },
      timestamp: new Date().toISOString(),
    });
  }
  const result = await validateAndResolveLaunchLocation(state, city, country);
  res.status(200).json({
    success: true,
    data: { ...result, locationRestrictionEnabled: true },
    timestamp: new Date().toISOString(),
  });
});

const joinWaitlist = asyncHandler(async (req, res) => {
  const parsed = waitlistSchema.parse(req.body || {});
  const normalizedCity = parsed.city.trim().toLowerCase();
  const cleanEmail = parsed.email.trim().toLowerCase();

  const existing = await Waitlist.findOne({ email: cleanEmail, normalizedCity }).lean();
  if (existing) {
    throw new ApiError(
      409,
      'WAITLIST_ALREADY_JOINED',
      'You are already on our waitlist for this city! We will notify you at launch.',
    );
  }

  const entry = await Waitlist.create({
    fullName: parsed.fullName,
    email: cleanEmail,
    state: parsed.state,
    city: parsed.city,
    normalizedCity,
  });

  res.status(201).json({
    success: true,
    data: {
      id: String(entry._id),
      fullName: entry.fullName,
      email: entry.email,
      state: entry.state,
      city: entry.city,
      createdAt: entry.createdAt.toISOString(),
    },
    message: `Thanks ${entry.fullName}! We'll notify you when we launch in ${entry.city}.`,
    timestamp: new Date().toISOString(),
  });
});

// --- ADMIN LOCATION CONTROLLERS ---

const adminListLocations = asyncHandler(async (req, res) => {
  await ensureLaunchLocationsSeeded();
  const { state, city, status } = req.query || {};
  const query = {};
  if (state) {
    query.$or = [
      { stateCode: String(state).trim().toUpperCase() },
      { stateName: new RegExp(String(state).trim(), 'i') },
    ];
  }
  if (city) {
    query.cityName = new RegExp(String(city).trim(), 'i');
  }
  if (status === 'active') query.isActive = true;
  if (status === 'inactive') query.isActive = false;

  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const [locations, userStats] = await Promise.all([
    LaunchLocation.find(query).sort({ stateName: 1, cityName: 1 }).lean(),
    Profile.aggregate([
      { $match: { isDemoSeed: { $ne: true }, city: { $nin: ['', null] } } },
      {
        $group: {
          _id: { $toLower: '$city' },
          totalUsers: { $sum: 1 },
          activeUsers: {
            $sum: {
              $cond: [{ $gte: ['$lastActiveAt', sevenDaysAgo] }, 1, 0],
            },
          },
        },
      },
    ]),
  ]);

  const statsMap = new Map(userStats.map((s) => [String(s._id || ''), s]));

  const items = locations.map((loc) => {
    const keys = [loc.cityName, ...(loc.cityAliases || [])].map((k) => String(k).toLowerCase());
    let totalUsers = 0;
    let activeUsers = 0;
    for (const k of keys) {
      const st = statsMap.get(k);
      if (st) {
        totalUsers += st.totalUsers || 0;
        activeUsers += st.activeUsers || 0;
      }
    }
    return {
      ...loc,
      id: String(loc._id),
      totalUsers,
      activeUsers,
    };
  });

  res.status(200).json({
    success: true,
    data: items,
    timestamp: new Date().toISOString(),
  });
});

const adminCreateLocation = asyncHandler(async (req, res) => {
  await ensureLaunchLocationsSeeded();
  const {
    stateName,
    stateCode,
    cityName,
    cityAliases = [],
    latitude,
    longitude,
    category = 'PRIMARY_LAUNCH',
    isActive,
  } = req.body || {};

  if (!String(stateName || '').trim() || !String(stateCode || '').trim() || !String(cityName || '').trim()) {
    throw new ApiError(400, 'BAD_REQUEST', 'stateName, stateCode, and cityName are required');
  }

  const lat = Number(latitude);
  const lng = Number(longitude);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    throw new ApiError(400, 'INVALID_COORDINATES', 'Valid latitude and longitude are required');
  }

  const cityId = slugifyCityId(cityName);
  const exists = await LaunchLocation.findOne({ cityId }).lean();
  if (exists) {
    throw new ApiError(409, 'DUPLICATE_LOCATION', `${cityName} already exists`);
  }

  let distanceFromHpKm = null;
  let geoVerificationStatus = 'verified';
  let finalActive = typeof isActive === 'boolean' ? isActive : true;

  if (category === 'PUNJAB_NEAR_HIMACHAL' || String(stateCode).toUpperCase() === 'PB') {
    distanceFromHpKm = distanceToHpBoundaryKm(lat, lng);
    if (distanceFromHpKm > 50 && typeof isActive !== 'boolean') {
      finalActive = false;
      geoVerificationStatus = 'pending_review';
    }
  }

  const created = await LaunchLocation.create({
    stateName: String(stateName).trim(),
    stateCode: String(stateCode).trim().toUpperCase(),
    cityName: String(cityName).trim(),
    cityId,
    cityAliases: Array.isArray(cityAliases) ? cityAliases.map((a) => String(a).trim()).filter(Boolean) : [],
    latitude: lat,
    longitude: lng,
    location: { type: 'Point', coordinates: [lng, lat] },
    isActive: finalActive,
    category,
    distanceFromHpKm,
    geoVerificationStatus,
    activationHistory: [
      {
        action: finalActive ? 'activated' : 'created',
        byAdminEmail: req.admin?.email || 'admin',
        reason: 'Added from Admin Panel',
      },
    ],
  });

  res.status(201).json({
    success: true,
    data: { ...created.toObject(), id: String(created._id) },
    timestamp: new Date().toISOString(),
  });
});

const adminUpdateLocation = asyncHandler(async (req, res) => {
  const { isActive, geoVerificationStatus, reason } = req.body || {};
  const loc = await LaunchLocation.findById(req.params.id);
  if (!loc) {
    throw new ApiError(404, 'LOCATION_NOT_FOUND', 'Location not found');
  }

  let action = 'updated';
  if (typeof isActive === 'boolean' && isActive !== loc.isActive) {
    loc.isActive = isActive;
    action = isActive ? 'activated' : 'deactivated';
  }
  if (['verified', 'pending_review', 'rejected', 'explicit_override'].includes(geoVerificationStatus)) {
    loc.geoVerificationStatus = geoVerificationStatus;
    if (geoVerificationStatus === 'verified' || geoVerificationStatus === 'explicit_override') {
      loc.isActive = true;
      action = 'approved';
    } else if (geoVerificationStatus === 'rejected') {
      loc.isActive = false;
      action = 'rejected';
    }
  }

  loc.activationHistory.unshift({
    action,
    byAdminEmail: req.admin?.email || 'admin',
    reason: String(reason || '').trim(),
    at: new Date(),
  });
  if (loc.activationHistory.length > 30) loc.activationHistory = loc.activationHistory.slice(0, 30);

  await loc.save();

  res.status(200).json({
    success: true,
    data: { ...loc.toObject(), id: String(loc._id) },
    timestamp: new Date().toISOString(),
  });
});

const adminToggleState = asyncHandler(async (req, res) => {
  const { isActive, reason } = req.body || {};
  if (typeof isActive !== 'boolean') {
    throw new ApiError(400, 'BAD_REQUEST', 'isActive boolean is required');
  }
  const stateCode = String(req.params.stateCode || '').trim().toUpperCase();
  const result = await LaunchLocation.updateMany(
    { stateCode },
    {
      $set: { isActive },
      $push: {
        activationHistory: {
          $each: [
            {
              action: isActive ? 'activated' : 'deactivated',
              byAdminEmail: req.admin?.email || 'admin',
              reason: String(reason || `State ${stateCode} bulk toggle`).trim(),
              at: new Date(),
            },
          ],
          $position: 0,
          $slice: 30,
        },
      },
    },
  );

  res.status(200).json({
    success: true,
    data: { stateCode, isActive, modifiedCount: result.modifiedCount || 0 },
    timestamp: new Date().toISOString(),
  });
});

const adminDeleteLocation = asyncHandler(async (req, res) => {
  const deleted = await LaunchLocation.findByIdAndDelete(req.params.id);
  if (!deleted) {
    throw new ApiError(404, 'LOCATION_NOT_FOUND', 'Location not found');
  }
  res.status(200).json({
    success: true,
    data: { deleted: true, id: req.params.id },
    timestamp: new Date().toISOString(),
  });
});

const adminListWaitlist = asyncHandler(async (req, res) => {
  const { state, city } = req.query || {};
  const query = {};
  if (state) query.state = new RegExp(String(state).trim(), 'i');
  if (city) query.city = new RegExp(String(city).trim(), 'i');

  const entries = await Waitlist.find(query).sort({ createdAt: -1 }).limit(200).lean();
  res.status(200).json({
    success: true,
    data: entries.map((e) => ({ ...e, id: String(e._id) })),
    timestamp: new Date().toISOString(),
  });
});

module.exports = {
  getAvailableLocations,
  getActiveStates,
  getCitiesByState,
  validateLocation,
  joinWaitlist,
  adminListLocations,
  adminCreateLocation,
  adminUpdateLocation,
  adminToggleState,
  adminDeleteLocation,
  adminListWaitlist,
};
