import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { asyncHandler, ApiError } from '../middlewares/error.middleware.js';
import User from '../models/User.model.js';
import Profile from '../models/Profile.model.js';
import Interest from '../models/Interest.model.js';
import Notification from '../models/Notification.model.js';
import Payment from '../models/Payment.model.js';
import SkipBlock from '../models/SkipBlock.model.js';
import AdminConfig from '../models/AdminConfig.model.js';
import DeletedAccountArchive from '../models/DeletedAccountArchive.model.js';
import { MEMBERSHIP_PLANS } from './subscriptionNotification.controller.js';
import {
  setupAdmin2FA,
  verifyAndEnableAdmin2FA,
  verifyAdminLoginOtp,
  disableAdmin2FA,
} from '../services/admin2fa.service.js';

const escapeRegex = (val) => String(val || '').slice(0, 80).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const formatPlanLabel = (tier = 'free') => {
  const clean = String(tier).toLowerCase();
  if (clean === 'gold') return 'Gold';
  if (clean === 'silver') return 'Silver';
  if (clean === 'premium') return 'Premium';
  return 'Free';
};

const formatVerificationLabel = (profile, user) => {
  if (user?.isSuspended) return 'Suspended';
  if (!profile?.onboardingCompleted) return 'Incomplete';
  if (profile.verificationStatus === 'verified') return 'Verified';
  if (profile.verificationStatus === 'rejected') return 'Rejected';
  return 'Pending';
};

const maskPhone = (phone = '') => {
  const digits = String(phone).replace(/\D/g, '');
  if (!digits) return '+91 ••••• ••000';
  return `+91 ••••• ••${digits.slice(-3)}`;
};

const formatShortDate = (date) => {
  if (!date) return 'Recently';
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return 'Recently';
  const now = new Date();
  const diffDays = Math.floor((now - d) / (1000 * 60 * 60 * 24));
  if (diffDays <= 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
};

const mapAdminUserRow = (profile, userMap) => {
  const user = profile.userId ? userMap.get(String(profile.userId)) : null;
  const rawPhone = profile.phone || user?.phone || '';
  return {
    id: String(profile._id),
    shortId: `LV-${String(profile._id).slice(-5).toUpperCase()}`,
    userId: profile.userId ? String(profile.userId) : null,
    name: profile.fullName || user?.name || 'Member',
    age: profile.age || 25,
    gender: profile.gender === 'Female' ? 'F' : 'M',
    city: profile.city || 'India',
    community: profile.religion || profile.community || 'Hindu',
    motherTongue: profile.motherTongue || 'Hindi',
    education: profile.education || 'Graduate',
    profession: profile.profession || 'Member',
    family: profile.familyType || 'Parents',
    phone: rawPhone,
    maskedPhone: maskPhone(rawPhone),
    email: profile.email || user?.email || '',
    plan: formatPlanLabel(user?.subscriptionTier),
    joined: formatShortDate(profile.createdAt),
    status: formatVerificationLabel(profile, user),
    verificationStatus: profile.verificationStatus || 'unverified',
    isSuspended: Boolean(user?.isSuspended),
    photo: (typeof profile.photos?.[0] === 'string' ? profile.photos[0] : profile.photos?.[0]?.url) || '',
  };
};

const mapWebsitePlans = () =>
  MEMBERSHIP_PLANS.map((p) => ({
    id: p.id,
    name: p.name,
    tagline: p.tagline || '',
    price: p.priceLabel,
    weeklyPrice: p.priceWeeklyInr ? `₹${p.priceWeeklyInr}` : '₹0',
    durationLabel: p.durationLabel || 'per month',
    badge: p.badge || '',
    hidden: false,
    features: p.features || [],
  }));

async function getOrCreateConfig() {
  let cfg = await AdminConfig.findOne({ key: 'default' });
  if (!cfg) {
    cfg = await AdminConfig.create({ key: 'default', plans: mapWebsitePlans() });
  } else if (
    !cfg.plans?.length ||
    cfg.plans.some((p) => p.id === 'basic' || (p.features || []).includes('Contact views limit'))
  ) {
    cfg.plans = mapWebsitePlans();
    await cfg.save();
  }
  return cfg;
}

async function resolveAndVerifyAdmin(email, password) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanPassword = String(password || '');

  if (!cleanEmail || !cleanPassword) {
    throw new ApiError(400, 'BAD_REQUEST', 'Email and password are required');
  }

  let authorized = false;
  let dbAdmin = await User.findOne({ email: cleanEmail, role: 'admin' }).select('+password +passwordHash');
  if (dbAdmin) {
    const hash = dbAdmin.passwordHash || dbAdmin.password || '';
    if (hash && (await bcrypt.compare(cleanPassword, hash))) {
      authorized = true;
    }
  }

  const envEmail = (process.env.ADMIN_EMAIL || 'admin@example.com').trim().toLowerCase();
  const envPass = process.env.ADMIN_PASSWORD || 'admin123';
  const isEnvAdminMatch =
    (cleanEmail === envEmail || cleanEmail === 'admin@laventra.com') && cleanPassword === envPass;

  if (!authorized && isEnvAdminMatch) {
    authorized = true;
    if (!dbAdmin) {
      const passwordHash = await bcrypt.hash(cleanPassword, 10);
      dbAdmin = await User.findOneAndUpdate(
        { email: cleanEmail },
        {
          $setOnInsert: {
            name: 'Super Admin',
            email: cleanEmail,
            role: 'admin',
            isPhoneVerified: true,
            passwordHash,
          },
        },
        { upsert: true, new: true },
      );
    }
  }

  if (!authorized || !dbAdmin) {
    throw new ApiError(401, 'INVALID_CREDENTIALS', 'Invalid admin email or password');
  }

  return { dbAdmin, adminRole: 'Super admin', cleanEmail };
}

const adminLogin = asyncHandler(async (req, res) => {
  const { email, password } = req.body || {};
  const { dbAdmin, adminRole, cleanEmail } = await resolveAndVerifyAdmin(email, password);

  if (dbAdmin.twoFactorEnabled) {
    const tempToken = jwt.sign(
      {
        type: 'admin_2fa_pending',
        adminId: String(dbAdmin._id),
        email: cleanEmail,
        role: adminRole,
      },
      env.JWT_ACCESS_SECRET,
      { expiresIn: '5m' },
    );

    return res.status(200).json({
      success: true,
      data: {
        requires2FA: true,
        tempToken,
        admin: {
          email: cleanEmail,
          role: adminRole,
          twoFactorEnabled: true,
        },
      },
      timestamp: new Date().toISOString(),
    });
  }

  const token = jwt.sign(
    {
      type: 'admin_access',
      adminId: String(dbAdmin._id),
      email: cleanEmail,
      role: adminRole,
    },
    env.JWT_ACCESS_SECRET,
    { expiresIn: '24h' },
  );

  return res.status(200).json({
    success: true,
    data: {
      requires2FA: false,
      token,
      admin: {
        email: cleanEmail,
        role: adminRole,
        twoFactorEnabled: false,
      },
    },
    timestamp: new Date().toISOString(),
  });
});

const adminVerify2FA = asyncHandler(async (req, res) => {
  const { tempToken, code } = req.body || {};
  if (!tempToken || !code) {
    throw new ApiError(400, 'BAD_REQUEST', 'Verification token and 6-digit code are required');
  }

  let payload;
  try {
    payload = jwt.verify(String(tempToken), env.JWT_ACCESS_SECRET);
  } catch {
    throw new ApiError(401, 'INVALID_TEMP_TOKEN', '2FA session expired. Please sign in again.');
  }

  if (payload.type !== 'admin_2fa_pending' || !payload.adminId) {
    throw new ApiError(401, 'INVALID_TEMP_TOKEN', 'Invalid 2FA verification token.');
  }

  const { usedRecoveryCode } = await verifyAdminLoginOtp(payload.adminId, code);

  const token = jwt.sign(
    {
      type: 'admin_access',
      adminId: String(payload.adminId),
      email: payload.email,
      role: payload.role || 'Super admin',
    },
    env.JWT_ACCESS_SECRET,
    { expiresIn: '24h' },
  );

  res.status(200).json({
    success: true,
    data: {
      token,
      usedRecoveryCode,
      admin: {
        email: payload.email,
        role: payload.role || 'Super admin',
        twoFactorEnabled: true,
      },
    },
    timestamp: new Date().toISOString(),
  });
});

async function resolveCurrentAdminDoc(reqAdmin) {
  const query = reqAdmin?.id
    ? { _id: reqAdmin.id, role: 'admin' }
    : { email: String(reqAdmin?.email || '').toLowerCase(), role: 'admin' };
  const admin = await User.findOne(query).select('+password +passwordHash +twoFactorRecoveryCodes');
  if (!admin) {
    throw new ApiError(404, 'ADMIN_NOT_FOUND', 'Admin account not found');
  }
  return admin;
}

const getAdmin2FAStatus = asyncHandler(async (req, res) => {
  const admin = await resolveCurrentAdminDoc(req.admin);
  res.status(200).json({
    success: true,
    data: {
      twoFactorEnabled: Boolean(admin.twoFactorEnabled),
      twoFactorVerifiedAt: admin.twoFactorVerifiedAt ? admin.twoFactorVerifiedAt.toISOString() : null,
      recoveryCodesRemaining: Array.isArray(admin.twoFactorRecoveryCodes)
        ? admin.twoFactorRecoveryCodes.length
        : 0,
    },
    timestamp: new Date().toISOString(),
  });
});

const setupAdmin2FAHandler = asyncHandler(async (req, res) => {
  const admin = await resolveCurrentAdminDoc(req.admin);
  const result = await setupAdmin2FA(admin._id);
  res.status(200).json({
    success: true,
    data: result,
    timestamp: new Date().toISOString(),
  });
});

const verifyAdmin2FASetupHandler = asyncHandler(async (req, res) => {
  const { code } = req.body || {};
  const admin = await resolveCurrentAdminDoc(req.admin);
  const result = await verifyAndEnableAdmin2FA(admin._id, code);
  res.status(200).json({
    success: true,
    data: result,
    message: 'Two-factor authentication enabled successfully',
    timestamp: new Date().toISOString(),
  });
});

const disableAdmin2FAHandler = asyncHandler(async (req, res) => {
  const { password, code } = req.body || {};
  if (!password || !code) {
    throw new ApiError(400, 'BAD_REQUEST', 'Current password and authenticator code are required');
  }
  const admin = await resolveCurrentAdminDoc(req.admin);
  await resolveAndVerifyAdmin(admin.email, password);
  const result = await disableAdmin2FA(admin._id, code);
  res.status(200).json({
    success: true,
    data: result,
    message: 'Two-factor authentication disabled',
    timestamp: new Date().toISOString(),
  });
});

const getDashboard = asyncHandler(async (_req, res) => {
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const monthStart = new Date(todayStart.getFullYear(), todayStart.getMonth(), 1);
  const sevenDaysAgo = new Date(todayStart);
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);

  const [
    totalUsers,
    newToday,
    premiumMembers,
    monthlyPayments,
    pendingVerifications,
    openReports,
    recentProfiles,
    signupsAgg,
  ] = await Promise.all([
    Profile.countDocuments({ isDemoSeed: { $ne: true } }),
    Profile.countDocuments({ isDemoSeed: { $ne: true }, createdAt: { $gte: todayStart } }),
    User.countDocuments({ subscriptionTier: { $ne: 'free' } }),
    Payment.aggregate([
      { $match: { status: 'succeeded', createdAt: { $gte: monthStart } } },
      { $group: { _id: null, total: { $sum: '$amountInr' } } },
    ]),
    Profile.countDocuments({ isDemoSeed: { $ne: true }, verificationStatus: 'pending' }),
    SkipBlock.countDocuments({ action: 'report', status: { $ne: 'Resolved' } }),
    Profile.find({ isDemoSeed: { $ne: true } })
      .select('userId fullName age gender city religion community motherTongue education profession familyType phone email createdAt onboardingCompleted verificationStatus')
      .sort({ createdAt: -1 })
      .limit(6)
      .lean(),
    Profile.aggregate([
      { $match: { isDemoSeed: { $ne: true }, createdAt: { $gte: sevenDaysAgo } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          count: { $sum: 1 },
        },
      },
    ]),
  ]);

  const userIds = recentProfiles.map((p) => p.userId).filter(Boolean);
  const users = await User.find({ _id: { $in: userIds } })
    .select('name phone email subscriptionTier isSuspended')
    .lean();
  const userMap = new Map(users.map((u) => [String(u._id), u]));

  const signupMap = new Map(signupsAgg.map((r) => [r._id, r.count]));
  const signups7d = [];
  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date(todayStart);
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    signups7d.push({
      day: d.toLocaleDateString('en-US', { weekday: 'short' }),
      count: signupMap.get(key) || 0,
    });
  }

  const revenueInr = monthlyPayments[0]?.total || 0;

  res.status(200).json({
    success: true,
    data: {
      kpis: {
        totalUsers,
        newToday,
        premiumMembers,
        revenueInr,
      },
      signups7d,
      attention: {
        pendingVerifications,
        openReports,
      },
      recentUsers: recentProfiles.map((p) => mapAdminUserRow(p, userMap)),
    },
    timestamp: new Date().toISOString(),
  });
});

const listUsers = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 7));
  const filterTab = String(req.query.filter || 'All');
  const search = String(req.query.search || '').trim();

  const profileQuery = { isDemoSeed: { $ne: true } };
  if (search) {
    const rx = new RegExp(escapeRegex(search), 'i');
    profileQuery.$or = [
      { fullName: rx },
      { city: rx },
      { phone: rx },
      { email: rx },
      { religion: rx },
    ];
  }

  if (filterTab === 'Verified') {
    profileQuery.verificationStatus = 'verified';
  } else if (filterTab === 'Incomplete') {
    profileQuery.onboardingCompleted = false;
  } else if (filterTab === 'Today') {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    profileQuery.createdAt = { $gte: startOfDay };
  }

  if (filterTab === 'Premium' || filterTab === 'Suspended') {
    const userFilter =
      filterTab === 'Premium'
        ? { subscriptionTier: { $ne: 'free' } }
        : { isSuspended: true };
    const matchedUsers = await User.find(userFilter).select('_id').lean();
    profileQuery.userId = { $in: matchedUsers.map((u) => u._id) };
  }

  const [total, profiles] = await Promise.all([
    Profile.countDocuments(profileQuery),
    Profile.find(profileQuery)
      .select({
        userId: 1,
        fullName: 1,
        age: 1,
        gender: 1,
        city: 1,
        religion: 1,
        community: 1,
        motherTongue: 1,
        education: 1,
        profession: 1,
        familyType: 1,
        phone: 1,
        email: 1,
        createdAt: 1,
        onboardingCompleted: 1,
        verificationStatus: 1,
      })
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
  ]);

  const userIds = profiles.map((p) => p.userId).filter(Boolean);
  const users = await User.find({ _id: { $in: userIds } })
    .select('name phone email subscriptionTier isSuspended')
    .lean();
  const userMap = new Map(users.map((u) => [String(u._id), u]));

  res.status(200).json({
    success: true,
    data: {
      users: profiles.map((p) => mapAdminUserRow(p, userMap)),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
        hasMore: page * limit < total,
      },
    },
    timestamp: new Date().toISOString(),
  });
});

const createUser = asyncHandler(async (req, res) => {
  const { name, age, gender, city, community, plan, phone, email } = req.body || {};
  if (!String(name || '').trim()) {
    throw new ApiError(400, 'BAD_REQUEST', 'Name is required');
  }

  const cleanEmail = email ? String(email).trim().toLowerCase() : undefined;
  const cleanPhone = phone ? String(phone).trim() : undefined;
  const tier = ['silver', 'gold', 'premium'].includes(String(plan || '').toLowerCase())
    ? String(plan).toLowerCase()
    : 'free';

  const user = await User.create({
    name: String(name).trim(),
    email: cleanEmail,
    phone: cleanPhone,
    subscriptionTier: tier,
    isPhoneVerified: Boolean(cleanPhone),
  });

  const profile = await Profile.create({
    userId: user._id,
    fullName: String(name).trim(),
    age: Number(age) || 26,
    gender: gender === 'M' || gender === 'Male' ? 'Male' : 'Female',
    city: String(city || 'Delhi').trim(),
    religion: community || 'Hindu',
    community: community || 'Hindu',
    phone: cleanPhone || '',
    email: cleanEmail,
    onboardingCompleted: true,
    verificationStatus: 'pending',
  });

  const userMap = new Map([[String(user._id), user]]);
  res.status(201).json({
    success: true,
    data: mapAdminUserRow(profile.toObject(), userMap),
    timestamp: new Date().toISOString(),
  });
});

const getUserById = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    throw new ApiError(404, 'NOT_FOUND', 'User not found');
  }
  const profile = await Profile.findById(req.params.id).lean();
  if (!profile) {
    throw new ApiError(404, 'NOT_FOUND', 'User not found');
  }
  const user = profile.userId ? await User.findById(profile.userId).lean() : null;
  const userMap = user ? new Map([[String(user._id), user]]) : new Map();

  res.status(200).json({
    success: true,
    data: mapAdminUserRow(profile, userMap),
    timestamp: new Date().toISOString(),
  });
});

const updateUserById = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    throw new ApiError(404, 'NOT_FOUND', 'User not found');
  }
  const profile = await Profile.findById(req.params.id);
  if (!profile) {
    throw new ApiError(404, 'NOT_FOUND', 'User not found');
  }

  const { city, education, profession, plan, verificationStatus, isSuspended } = req.body || {};
  if (city !== undefined) profile.city = String(city).trim();
  if (education !== undefined) profile.education = String(education).trim();
  if (profession !== undefined) profile.profession = String(profession).trim();
  if (['unverified', 'pending', 'verified', 'rejected'].includes(verificationStatus)) {
    profile.verificationStatus = verificationStatus;
  }
  await profile.save();

  const io = req.app.get('io');
  if (io) {
    io.emit('profile:updated', {
      profileId: String(profile._id),
      verificationStatus: profile.verificationStatus,
      verified: profile.verificationStatus === 'verified',
      updatedAt: new Date().toISOString(),
    });
  }

  let user = null;
  if (profile.userId) {
    user = await User.findById(profile.userId);
    if (user) {
      if (plan !== undefined) {
        const tier = String(plan).toLowerCase();
        if (['free', 'silver', 'gold', 'premium'].includes(tier)) {
          user.subscriptionTier = tier;
        }
      }
      if (typeof isSuspended === 'boolean') {
        user.isSuspended = isSuspended;
      }
      await user.save();
    }
  }

  const userMap = user ? new Map([[String(user._id), user.toObject()]]) : new Map();
  res.status(200).json({
    success: true,
    data: mapAdminUserRow(profile.toObject(), userMap),
    timestamp: new Date().toISOString(),
  });
});

const getVerifications = asyncHandler(async (req, res) => {
  const search = String(req.query.search || '').trim();
  const query = { verificationStatus: 'pending', isDemoSeed: { $ne: true } };
  if (search) {
    const rx = new RegExp(escapeRegex(search), 'i');
    query.$or = [{ fullName: rx }, { city: rx }, { phone: rx }];
  }

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const [pendingProfiles, approvedToday, rejectedToday] = await Promise.all([
    Profile.find(query)
      .select({ fullName: 1, city: 1, dob: 1, liveSelfiePhoto: 1, photos: { $slice: 1 } })
      .sort({ updatedAt: -1 })
      .limit(20)
      .lean(),
    Profile.countDocuments({ isDemoSeed: { $ne: true }, verificationStatus: 'verified', updatedAt: { $gte: todayStart } }),
    Profile.countDocuments({ isDemoSeed: { $ne: true }, verificationStatus: 'rejected', updatedAt: { $gte: todayStart } }),
  ]);

  const queue = pendingProfiles.map((p) => {
    const firstPhoto = p.photos?.[0];
    return {
      id: String(p._id),
      userId: `LV-${String(p._id).slice(-5).toUpperCase()}`,
      name: p.fullName || 'Member',
      city: p.city || '',
      photo: p.liveSelfiePhoto || (typeof firstPhoto === 'string' ? firstPhoto : firstPhoto?.url) || '',
      nameMatch: 'check',
      dobMatch: p.dob ? 'check' : 'review',
      faceMatch: p.liveSelfiePhoto || p.photos?.length ? 'check' : 'review',
    };
  });

  const reviewedCount = approvedToday + rejectedToday;
  const avgReviewTime = reviewedCount > 0 ? '< 24h' : '—';

  res.status(200).json({
    success: true,
    data: {
      kpis: {
        pending: queue.length,
        approvedToday,
        rejectedToday,
        avgReviewTime,
      },
      queue,
    },
    timestamp: new Date().toISOString(),
  });
});

const decideVerification = asyncHandler(async (req, res) => {
  const { decision } = req.body || {};
  if (!['approve', 'reject'].includes(decision)) {
    throw new ApiError(400, 'BAD_REQUEST', 'decision must be approve or reject');
  }
  const profile = await Profile.findById(req.params.id);
  if (!profile) {
    throw new ApiError(404, 'NOT_FOUND', 'Profile not found');
  }
  profile.verificationStatus = decision === 'approve' ? 'verified' : 'rejected';
  await profile.save();

  if (profile.userId) {
    await Notification.create({
      userId: profile.userId,
      type: 'verification_update',
      title: decision === 'approve' ? 'Profile Verified!' : 'Verification Rejected',
      body:
        decision === 'approve'
          ? 'Your profile has been approved and is now Verified by TheLaventra.'
          : 'Your verification request was not approved. Please review your profile details and resubmit.',
      read: false,
    }).catch(() => {});
  }

  const io = req.app.get('io');
  if (io) {
    io.emit('profile:updated', {
      profileId: String(profile._id),
      verificationStatus: profile.verificationStatus,
      verified: profile.verificationStatus === 'verified',
      updatedAt: new Date().toISOString(),
    });
  }

  res.status(200).json({
    success: true,
    data: { id: String(profile._id), verificationStatus: profile.verificationStatus },
    timestamp: new Date().toISOString(),
  });
});

const getReports = asyncHandler(async (req, res) => {
  const statusFilter = String(req.query.status || 'Open');
  const search = String(req.query.search || '').trim().toLowerCase();

  const rows = await SkipBlock.find({ action: 'report' })
    .populate('profileId', 'fullName city')
    .sort({ createdAt: -1 })
    .lean();

  const items = rows
    .map((r) => ({
      id: `R-${String(r._id).slice(-4).toUpperCase()}`,
      rawId: String(r._id),
      user: r.profileId?.fullName || 'Member',
      reason: r.reason || 'Suspicious activity',
      priority: /money|scam|fake|abuse/i.test(r.reason || '') ? 'High' : 'Medium',
      status: r.status || 'Open',
      createdAt: r.createdAt,
    }))
    .filter((item) => {
      if (statusFilter && item.status !== statusFilter) return false;
      if (search && !`${item.id} ${item.user} ${item.reason}`.toLowerCase().includes(search)) {
        return false;
      }
      return true;
    });

  res.status(200).json({
    success: true,
    data: { reports: items },
    timestamp: new Date().toISOString(),
  });
});

const updateReport = asyncHandler(async (req, res) => {
  const { status } = req.body || {};
  if (!['Open', 'In review', 'Resolved', 'Rejected'].includes(status)) {
    throw new ApiError(400, 'BAD_REQUEST', 'Invalid report status');
  }
  const updated = await SkipBlock.findByIdAndUpdate(
    req.params.id,
    { $set: { status } },
    { new: true },
  );
  if (!updated) {
    throw new ApiError(404, 'NOT_FOUND', 'Report not found');
  }

  let userBlocked = false;
  if (status === 'Resolved' && updated.profileId) {
    const reportedProfile = await Profile.findById(updated.profileId).select('userId');
    if (reportedProfile?.userId) {
      await User.findByIdAndUpdate(reportedProfile.userId, {
        $set: { isSuspended: true },
      });
      userBlocked = true;
    }
  }

  res.status(200).json({
    success: true,
    data: { id: String(updated._id), status: updated.status, userBlocked },
    timestamp: new Date().toISOString(),
  });
});

const getMatches = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));

  const [totalSent, acceptedCount, declinedCount, rows] = await Promise.all([
    Interest.countDocuments(),
    Interest.countDocuments({ status: 'accepted' }),
    Interest.countDocuments({ status: 'declined' }),
    Interest.find()
      .populate('userId', 'name')
      .populate('profileId', 'fullName')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
  ]);

  const items = rows.map((r) => ({
    id: String(r._id),
    memberA: r.userId?.name || 'Member',
    memberB: r.profileId?.fullName || 'Member',
    compatibility: `${r.isSuperLike ? 92 : 82}%`,
    date: formatShortDate(r.createdAt),
    status:
      r.status === 'accepted'
        ? 'Mutual'
        : r.status === 'declined'
          ? 'Declined'
          : 'Waiting',
  }));

  const acceptanceRate = totalSent
    ? `${((acceptedCount / totalSent) * 100).toFixed(1)}%`
    : '0%';

  res.status(200).json({
    success: true,
    data: {
      kpis: {
        sent: totalSent,
        accepted: acceptedCount,
        mutual: acceptedCount,
        declined: declinedCount,
        acceptanceRate,
      },
      matches: items,
      pagination: {
        page,
        limit,
        total: totalSent,
        totalPages: Math.max(1, Math.ceil(totalSent / limit)),
      },
    },
    timestamp: new Date().toISOString(),
  });
});

const getPayments = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));

  const [totalTx, failedCount, revenueAgg, rows] = await Promise.all([
    Payment.countDocuments(),
    Payment.countDocuments({ status: 'failed' }),
    Payment.aggregate([
      { $match: { status: 'succeeded' } },
      { $group: { _id: null, total: { $sum: '$amountInr' } } },
    ]),
    Payment.find()
      .populate('userId', 'name email')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
  ]);

  const items = rows.map((p) => ({
    id: `TX-${String(p._id).slice(-4).toUpperCase()}`,
    user: p.userId?.name || p.userId?.email || 'Member',
    plan: formatPlanLabel(p.tier),
    amount: `₹${p.amountInr}`,
    method: p.mode === 'cashfree_live' ? 'Cashfree' : 'UPI / Test',
    status: p.status === 'succeeded' ? 'Success' : p.status === 'failed' ? 'Failed' : p.status,
  }));

  res.status(200).json({
    success: true,
    data: {
      kpis: {
        revenueInr: revenueAgg[0]?.total || 0,
        transactions: totalTx,
        failed: failedCount,
        refundRequests: 0,
      },
      payments: items,
      pagination: {
        page,
        limit,
        total: totalTx,
        totalPages: Math.max(1, Math.ceil(totalTx / limit)),
      },
    },
    timestamp: new Date().toISOString(),
  });
});

const getConfig = asyncHandler(async (_req, res) => {
  const cfg = await getOrCreateConfig();
  res.status(200).json({
    success: true,
    data: cfg,
    timestamp: new Date().toISOString(),
  });
});

const savePlanConfig = asyncHandler(async (req, res) => {
  const { id, name, tagline, price, weeklyPrice, durationLabel, badge, hidden, features, limits } = req.body || {};
  if (!String(name || '').trim()) {
    throw new ApiError(400, 'BAD_REQUEST', 'Plan name is required');
  }
  const cfg = await getOrCreateConfig();
  const slugId =
    String(id || '')
      .trim()
      .toLowerCase() ||
    String(name)
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') ||
    `plan-${Date.now()}`;
  const cleanFeatures = Array.isArray(features)
    ? features.map((f) => String(f).trim()).filter(Boolean)
    : typeof features === 'string'
      ? features.split('\n').map((f) => f.trim()).filter(Boolean)
      : [];
  const cleanPlan = {
    id: slugId,
    name: String(name).trim(),
    tagline: String(tagline || '').trim(),
    price: String(price || '₹0').trim(),
    weeklyPrice: String(weeklyPrice || '₹0').trim(),
    durationLabel: String(durationLabel || 'per month').trim(),
    badge: String(badge || '').trim(),
    hidden: Boolean(hidden),
    features: cleanFeatures.length
      ? cleanFeatures
      : ['Unlimited interests', 'Direct chat access', 'Profile spotlight'],
    limits: limits && typeof limits === 'object' ? limits : undefined,
  };
  const idx = cfg.plans.findIndex((p) => p.id === cleanPlan.id);
  if (idx >= 0) cfg.plans[idx] = cleanPlan;
  else cfg.plans.push(cleanPlan);
  cfg.markModified('plans');
  await cfg.save();

  res.status(200).json({
    success: true,
    data: cfg.plans,
    timestamp: new Date().toISOString(),
  });
});

const deletePlanConfig = asyncHandler(async (req, res) => {
  const planId = String(req.params.id || '').trim();
  if (!planId) {
    throw new ApiError(400, 'BAD_REQUEST', 'Plan id is required');
  }
  const cfg = await getOrCreateConfig();
  const nextPlans = (cfg.plans || []).filter((p) => String(p.id) !== planId);
  if (nextPlans.length === (cfg.plans || []).length) {
    throw new ApiError(404, 'PLAN_NOT_FOUND', 'Plan not found');
  }
  cfg.plans = nextPlans;
  cfg.markModified('plans');
  await cfg.save();

  res.status(200).json({
    success: true,
    data: cfg.plans,
    timestamp: new Date().toISOString(),
  });
});

const saveCouponConfig = asyncHandler(async (req, res) => {
  const { code, discount, expires, expiresAt, usageLimit, status } = req.body || {};
  const cleanCode = String(code || '').trim().toUpperCase();
  if (!cleanCode) {
    throw new ApiError(400, 'BAD_REQUEST', 'Coupon code is required');
  }
  const cfg = await getOrCreateConfig();
  const existing = (cfg.coupons || []).find((c) => String(c.code).toUpperCase() === cleanCode);

  let parsedExpiresAt = null;
  if (expiresAt) {
    const rawDate = String(expiresAt).trim();
    const d = /^\d{4}-\d{2}-\d{2}$/.test(rawDate)
      ? new Date(`${rawDate}T23:59:59.999+05:30`)
      : new Date(rawDate);
    if (!Number.isNaN(d.getTime())) {
      parsedExpiresAt = d;
    }
  }

  let formattedExpires = String(expires || '').trim();
  if (!formattedExpires && parsedExpiresAt) {
    formattedExpires = parsedExpiresAt.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      timeZone: 'Asia/Kolkata',
    });
  } else if (parsedExpiresAt && /^\d{4}-\d{2}-\d{2}$/.test(String(expiresAt || '').trim())) {
    formattedExpires = parsedExpiresAt.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      timeZone: 'Asia/Kolkata',
    });
  }

  let parsedLimit = null;
  if (usageLimit !== undefined && usageLimit !== null && String(usageLimit).trim() !== '') {
    const num = Number(usageLimit);
    if (!Number.isFinite(num) || num < 1) {
      throw new ApiError(400, 'BAD_REQUEST', 'Usage limit must be at least 1');
    }
    parsedLimit = Math.floor(num);
  }

  const entry = {
    code: cleanCode,
    discount: String(discount || '10% off').trim(),
    expires: formattedExpires || 'No expiry',
    expiresAt: parsedExpiresAt,
    usageLimit: parsedLimit,
    usedCount: existing?.usedCount || 0,
    status: status === 'Inactive' ? 'Inactive' : 'Active',
  };
  const idx = cfg.coupons.findIndex((c) => String(c.code).toUpperCase() === cleanCode);
  if (idx >= 0) cfg.coupons[idx] = entry;
  else cfg.coupons.unshift(entry);
  cfg.markModified('coupons');
  await cfg.save();

  res.status(200).json({
    success: true,
    data: cfg.coupons,
    timestamp: new Date().toISOString(),
  });
});

const deleteCouponConfig = asyncHandler(async (req, res) => {
  const targetCode = decodeURIComponent(String(req.params.code || '')).trim().toUpperCase();
  const cfg = await getOrCreateConfig();
  cfg.coupons = cfg.coupons.filter((c) => String(c.code).toUpperCase() !== targetCode);
  await cfg.save();

  res.status(200).json({
    success: true,
    data: cfg.coupons,
    timestamp: new Date().toISOString(),
  });
});

const getPublicContent = asyncHandler(async (_req, res) => {
  const cfg = await getOrCreateConfig();
  res.status(200).json({
    success: true,
    data: cfg.contentItems || [],
    timestamp: new Date().toISOString(),
  });
});

const saveContentConfig = asyncHandler(async (req, res) => {
  const { id, item, type, body, imageUrl } = req.body || {};
  if (!String(item || '').trim()) {
    throw new ApiError(400, 'BAD_REQUEST', 'Content title is required');
  }
  const cfg = await getOrCreateConfig();
  const entry = {
    id: id || `c-${Date.now()}`,
    item: String(item).trim(),
    type: String(type || 'Banner').trim(),
    updated: 'Today',
    body: String(body || ''),
    imageUrl: String(imageUrl || '').trim(),
  };
  const idx = cfg.contentItems.findIndex((c) => c.id === entry.id);
  if (idx >= 0) cfg.contentItems[idx] = entry;
  else cfg.contentItems.unshift(entry);
  await cfg.save();

  res.status(200).json({
    success: true,
    data: cfg.contentItems,
    timestamp: new Date().toISOString(),
  });
});

const inviteAdminRole = asyncHandler(async (req, res) => {
  const { admin, role, access } = req.body || {};
  if (!String(admin || '').trim()) {
    throw new ApiError(400, 'BAD_REQUEST', 'Admin name or email is required');
  }
  const cfg = await getOrCreateConfig();
  cfg.roles.push({
    id: `adm-${Date.now()}`,
    admin: String(admin).trim(),
    role: String(role || 'Moderator').trim(),
    twoFa: 'On',
    access: String(access || 'Reports, Verification').trim(),
  });
  await cfg.save();

  res.status(201).json({
    success: true,
    data: cfg.roles,
    timestamp: new Date().toISOString(),
  });
});

const updateSettingsConfig = asyncHandler(async (req, res) => {
  const {
    requireIdForChat,
    hidePhonesUntilMutual,
    auditAdminActions,
    locationRestrictionEnabled,
  } = req.body || {};

  const setFields = {};
  if (typeof requireIdForChat === 'boolean') {
    setFields['settings.requireIdForChat'] = requireIdForChat;
  }
  if (typeof hidePhonesUntilMutual === 'boolean') {
    setFields['settings.hidePhonesUntilMutual'] = hidePhonesUntilMutual;
  }
  if (typeof auditAdminActions === 'boolean') {
    setFields['settings.auditAdminActions'] = auditAdminActions;
  }
  if (typeof locationRestrictionEnabled === 'boolean') {
    setFields['settings.locationRestrictionEnabled'] = locationRestrictionEnabled;
  }

  const updated = Object.keys(setFields).length
    ? await AdminConfig.findOneAndUpdate(
        { key: 'default' },
        { $set: setFields },
        { new: true, upsert: true, setDefaultsOnInsert: true },
      ).lean()
    : await AdminConfig.findOne({ key: 'default' }).lean();

  res.status(200).json({
    success: true,
    data: updated?.settings || {
      requireIdForChat: true,
      hidePhonesUntilMutual: true,
      auditAdminActions: true,
      locationRestrictionEnabled: true,
    },
    timestamp: new Date().toISOString(),
  });
});

const listDeletedUsers = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 7));
  const search = String(req.query.search || '').trim();

  const query = {};
  if (search) {
    const rx = new RegExp(escapeRegex(search), 'i');
    query.$or = [
      { name: rx },
      { email: rx },
      { phone: rx },
      { city: rx },
      { community: rx },
    ];
  }

  const [total, docs] = await Promise.all([
    DeletedAccountArchive.countDocuments(query),
    DeletedAccountArchive.find(query)
      .select('originalUserId originalProfileId name email phone subscriptionTier gender age city community verificationStatus deletedBy reason deletedAt')
      .sort({ deletedAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
  ]);

  res.status(200).json({
    success: true,
    data: {
      users: docs.map((d) => ({
        id: String(d._id),
        shortId: `DEL-${String(d.originalProfileId || d.originalUserId).slice(-5).toUpperCase()}`,
        originalUserId: String(d.originalUserId),
        originalProfileId: d.originalProfileId ? String(d.originalProfileId) : null,
        name: d.name || 'Member',
        age: d.age || '—',
        gender: d.gender === 'Female' ? 'F' : d.gender === 'Male' ? 'M' : '—',
        city: d.city || 'India',
        community: d.community || '—',
        plan: formatPlanLabel(d.subscriptionTier),
        status: 'Deleted',
        phone: d.phone || '',
        email: d.email || '',
        deletedBy: d.deletedBy || 'self',
        reason: d.reason || '',
        deletedAt: d.deletedAt,
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
        hasMore: page * limit < total,
      },
    },
    timestamp: new Date().toISOString(),
  });
});

const getDeletedUserById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'BAD_REQUEST', 'Invalid deleted user archive id');
  }
  const archive = await DeletedAccountArchive.findById(id).lean();
  if (!archive) {
    throw new ApiError(404, 'NOT_FOUND', 'Deleted user archive not found');
  }
  res.status(200).json({
    success: true,
    data: {
      ...archive,
      id: String(archive._id),
    },
    timestamp: new Date().toISOString(),
  });
});

export {
  adminLogin,
  adminVerify2FA,
  getAdmin2FAStatus,
  setupAdmin2FAHandler,
  verifyAdmin2FASetupHandler,
  disableAdmin2FAHandler,
  getDashboard,
  listUsers,
  listDeletedUsers,
  getDeletedUserById,
  createUser,
  getUserById,
  updateUserById,
  getVerifications,
  decideVerification,
  getReports,
  updateReport,
  getMatches,
  getPayments,
  getConfig,
  savePlanConfig,
  deletePlanConfig,
  saveCouponConfig,
  deleteCouponConfig,
  saveContentConfig,
  getPublicContent,
  inviteAdminRole,
  updateSettingsConfig,
};