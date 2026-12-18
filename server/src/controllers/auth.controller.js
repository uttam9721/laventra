const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { env } = require('../config/env');
const { asyncHandler, ApiError } = require('../middlewares/error.middleware');
const { ChatThread, Message } = require('../models/Chat.model');
const Interest = require('../models/Interest.model');
const Notification = require('../models/Notification.model');
const Profile = require('../models/Profile.model');
const Shortlist = require('../models/Shortlist.model');
const SkipBlock = require('../models/SkipBlock.model');
const User = require('../models/User.model');
const {
  hashToken,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} = require('../services/token.service');
const twilioService = require('../services/twilio.service');

async function seedUserStarterExperience(userId) {
  const existingInterests = await Interest.countDocuments({ userId });
  if (existingInterests > 0) return;

  const seeded = await Profile.find({ isDemoSeed: true }).limit(4);
  if (seeded.length < 3) return;

  const [p1, p2, p3] = seeded;
  await Interest.insertMany([
    {
      userId,
      profileId: p2._id,
      direction: 'received',
      status: 'pending',
      note: 'Namaste! Our family loved your profile and educational background.',
    },
    {
      userId,
      profileId: p1._id,
      direction: 'sent',
      status: 'accepted',
      note: 'Namaste! Felt a wonderful alignment in values.',
    },
  ]);

  await Shortlist.create({ userId, profileId: p1._id }).catch(() => {});

  const thread = await ChatThread.create({
    userId,
    profileId: p1._id,
    unreadCount: 1,
    lastMessage: 'Would love to speak over a call this weekend.',
    lastMessageAt: new Date(),
  });

  await Message.insertMany([
    {
      threadId: thread._id,
      sender: 'them',
      text: 'Namaste! Thank you for sending the interest. My parents also really liked your profile.',
      read: true,
    },
    {
      threadId: thread._id,
      sender: 'them',
      text: 'Would love to speak over a call this weekend.',
      read: false,
    },
  ]);

  await Notification.insertMany([
    {
      userId,
      type: 'new_interest',
      title: 'New Interest Received',
      body: `${p2.fullName} (${p2.profession}, ${p2.city}) expressed interest in your profile.`,
      profileId: p2._id,
      read: false,
    },
    {
      userId,
      type: 'accepted_interest',
      title: 'Interest Accepted!',
      body: `${p1.fullName} accepted your interest. Start a conversation now.`,
      profileId: p1._id,
      read: false,
    },
    {
      userId,
      type: 'profile_view',
      title: 'Profile View',
      body: `${p3.fullName} from ${p3.city} viewed your profile.`,
      profileId: p3._id,
      read: true,
    },
  ]);
}

const sendOtp = asyncHandler(async (req, res) => {
  const { dialCode, phone } = req.body;
  const result = await twilioService.sendOtp({ dialCode, phone });
  const maskedPhone =
    phone.length >= 4 ? `${dialCode} ******${phone.slice(-4)}` : `${dialCode} ${phone}`;

  res.status(200).json({
    success: true,
    data: {
      otpSent: true,
      expiresInSeconds: result.expiresInSeconds,
      maskedPhone,
      channel: result.channel,
      ...(result.demoHint ? { demoHint: result.demoHint } : {}),
    },
    message:
      result.channel === 'dev_fallback'
        ? 'Development fallback OTP ready'
        : 'OTP sent via Twilio',
    timestamp: new Date().toISOString(),
  });
});

const verifyOtp = asyncHandler(async (req, res) => {
  const { dialCode, phone, otp } = req.body;
  const { e164Phone, verifiedVia } = await twilioService.verifyOtp({
    dialCode,
    phone,
    otp,
  });

  let user = await User.findOne({ e164Phone });
  if (!user) {
    user = await User.create({
      dialCode,
      phone,
      e164Phone,
      isPhoneVerified: true,
      lastLoginAt: new Date(),
    });
  } else {
    user.isPhoneVerified = true;
    user.lastLoginAt = new Date();
  }

  let profile = await Profile.findOne({ userId: user._id });
  if (!profile) {
    profile = await Profile.create({ userId: user._id });
    await seedUserStarterExperience(user._id);
  }

  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);
  user.refreshTokenHash = hashToken(refreshToken);
  await user.save();

  res.status(200).json({
    success: true,
    data: {
      session: {
        userId: String(user._id),
        phone: user.phone,
        dialCode: user.dialCode,
        accessToken,
        refreshToken,
        isDemo: verifiedVia === 'dev_fallback',
        verifiedVia,
        authenticatedAt: new Date().toISOString(),
      },
      hasCompletedProfile: Boolean(profile.onboardingCompleted),
      profile,
      settings: {
        privacy: user.privacy,
        notificationPrefs: user.notificationPrefs,
        themePreference: user.themePreference,
        subscriptionTier: user.subscriptionTier,
      },
    },
    timestamp: new Date().toISOString(),
  });
});

const refreshSession = asyncHandler(async (req, res) => {
  const { refreshToken } = req.body;
  const payload = verifyRefreshToken(refreshToken);
  const user = await User.findById(payload.sub).select('+refreshTokenHash');

  if (!user || !user.refreshTokenHash || user.refreshTokenHash !== hashToken(refreshToken)) {
    throw new ApiError(401, 'INVALID_REFRESH_TOKEN', 'Refresh token is invalid or revoked');
  }

  const nextAccessToken = signAccessToken(user);
  const nextRefreshToken = signRefreshToken(user);
  user.refreshTokenHash = hashToken(nextRefreshToken);
  await user.save();

  res.status(200).json({
    success: true,
    data: {
      accessToken: nextAccessToken,
      refreshToken: nextRefreshToken,
    },
    timestamp: new Date().toISOString(),
  });
});

const logout = asyncHandler(async (req, res) => {
  await User.findByIdAndUpdate(req.user._id, { $unset: { refreshTokenHash: 1 } });
  res.status(200).json({
    success: true,
    data: { loggedOut: true },
    message: 'Logged out cleanly',
    timestamp: new Date().toISOString(),
  });
});

const getMe = asyncHandler(async (req, res) => {
  const profile = await Profile.findOne({ userId: req.user._id });
  res.status(200).json({
    success: true,
    data: {
      user: {
        id: String(req.user._id),
        phone: req.user.phone,
        dialCode: req.user.dialCode,
        subscriptionTier: req.user.subscriptionTier,
        subscriptionActivatedAt: req.user.subscriptionActivatedAt,
        subscriptionCanceledAt: req.user.subscriptionCanceledAt,
        privacy: req.user.privacy,
        notificationPrefs: req.user.notificationPrefs,
        themePreference: req.user.themePreference,
      },
      profile,
      devMode: !env.hasTwilioVerify && !env.hasTwilioSms,
    },
    timestamp: new Date().toISOString(),
  });
});

async function verifyPassword(password, storedHash) {
  if (!storedHash) return false;
  if (storedHash.startsWith('$2')) {
    return bcrypt.compare(password, storedHash);
  }
  if (!storedHash.includes(':')) return false;
  const [salt, keyHex] = storedHash.split(':');
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  if (keyBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(keyBuf, derivedBuf);
}

const registerUser = asyncHandler(async (req, res) => {
  const { name, fullName, email, password, phone, dialCode = '+91' } = req.body;
  const resolvedName = (name || fullName || '').trim();
  const e164Phone = phone ? `${dialCode}${phone}` : undefined;

  const existingEmail = await User.findOne({ email });
  if (existingEmail) {
    throw new ApiError(409, 'EMAIL_EXISTS', 'An account with this email already exists');
  }
  if (e164Phone) {
    const existingPhone = await User.findOne({ $or: [{ e164Phone }, { phone }] });
    if (existingPhone) {
      throw new ApiError(409, 'PHONE_EXISTS', 'An account with this mobile number already exists');
    }
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  const user = await User.create({
    name: resolvedName,
    email,
    password: hashedPassword,
    passwordHash: hashedPassword,
    ...(phone ? { phone, dialCode, e164Phone } : {}),
    lastLoginAt: new Date(),
  });

  const profile = await Profile.create({
    userId: user._id,
    fullName: resolvedName,
    email,
    ...(phone ? { phone } : {}),
    onboardingCompleted: false,
  });

  await seedUserStarterExperience(user._id);

  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);
  user.refreshTokenHash = hashToken(refreshToken);
  await user.save();

  const safeUser = {
    _id: user._id,
    name: user.name,
    email: user.email,
    phone: user.phone || '',
  };

  res.status(201).json({
    success: true,
    message: 'User registered successfully',
    token: accessToken,
    user: safeUser,
    data: {
      session: {
        accessToken,
        refreshToken,
        userId: String(user._id),
        email: user.email,
        phone: user.phone || '',
        dialCode: user.dialCode || '+91',
        isLoggedIn: true,
        onboardingCompleted: Boolean(profile.onboardingCompleted),
      },
      profile,
      settings: {
        privacy: user.privacy,
        notificationPrefs: user.notificationPrefs,
        themePreference: user.themePreference,
        subscriptionTier: user.subscriptionTier,
      },
    },
    timestamp: new Date().toISOString(),
  });
});

const loginUser = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select('+password +passwordHash');
  if (!user) {
    throw new ApiError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
  }

  const validPassword = await verifyPassword(password, user.password || user.passwordHash);
  if (!validPassword) {
    throw new ApiError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
  }

  user.lastLoginAt = new Date();
  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);
  user.refreshTokenHash = hashToken(refreshToken);
  await user.save();

  const profile = await Profile.findOne({ userId: user._id });
  const safeUser = {
    _id: user._id,
    name: user.name || profile?.fullName || '',
    email: user.email,
    phone: user.phone || '',
  };

  res.status(200).json({
    success: true,
    message: 'Login successful',
    token: accessToken,
    user: safeUser,
    data: {
      session: {
        accessToken,
        refreshToken,
        userId: String(user._id),
        email: user.email,
        phone: user.phone || '',
        dialCode: user.dialCode || '+91',
        isLoggedIn: true,
        onboardingCompleted: Boolean(profile?.onboardingCompleted),
      },
      profile: profile || null,
      settings: {
        privacy: user.privacy,
        notificationPrefs: user.notificationPrefs,
        themePreference: user.themePreference,
        subscriptionTier: user.subscriptionTier,
      },
    },
    timestamp: new Date().toISOString(),
  });
});

const updatebyID = asyncHandler(async (req, res) => {
  const allowed = { ...req.body };
  delete allowed.password;
  delete allowed.passwordHash;
  delete allowed.refreshTokenHash;
  const user = await User.findByIdAndUpdate(req.params.id, allowed, { new: true });
  if (!user) {
    throw new ApiError(404, 'USER_NOT_FOUND', 'User not found');
  }
  res.status(200).json({
    success: true,
    message: 'User updated successfully',
    user,
    timestamp: new Date().toISOString(),
  });
});

const getAllUsers = asyncHandler(async (_req, res) => {
  const users = await User.find().sort({ createdAt: -1 });
  res.status(200).json({
    success: true,
    message: 'Users fetched successfully',
    users,
    timestamp: new Date().toISOString(),
  });
});

const deletebyId = asyncHandler(async (req, res) => {
  const user = await User.findByIdAndDelete(req.params.id);
  if (!user) {
    throw new ApiError(404, 'USER_NOT_FOUND', 'User not found');
  }
  await Profile.deleteOne({ userId: user._id });
  res.status(200).json({
    success: true,
    message: 'User deleted successfully',
    user,
    timestamp: new Date().toISOString(),
  });
});

module.exports = {
  sendOtp,
  verifyOtp,
  registerUser,
  loginUser,
  registerWithEmail: registerUser,
  loginWithEmail: loginUser,
  updatebyID,
  getAllUsers,
  deletebyId,
  refreshSession,
  logout,
  getMe,
};
