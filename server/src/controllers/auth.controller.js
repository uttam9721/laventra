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

  // Remove any orphan profile with the same email (e.g. from a previously deleted user)
  const orphanProfile = await Profile.findOne({ email }).select('userId');
  if (orphanProfile) {
    const ownerExists = await User.exists({ _id: orphanProfile.userId });
    if (!ownerExists) {
      await Profile.deleteOne({ _id: orphanProfile._id });
    }
  }

  let profile;
  try {
    profile = await Profile.create({
      userId: user._id,
      fullName: resolvedName,
      email,
      ...(phone ? { phone } : {}),
      onboardingCompleted: false,
    });
  } catch (err) {
    await User.findByIdAndDelete(user._id).catch(() => {});
    throw err;
  }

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

const forgotPassword = asyncHandler(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const user = await User.findOne({ email });

  let devCode;
  if (user && !user.isSuspended) {
    const code = String(crypto.randomInt(100000, 1000000));
    user.resetPasswordOtpHash = hashToken(code);
    user.resetPasswordExpiresAt = new Date(Date.now() + 10 * 60 * 1000);
    user.resetPasswordAttempts = 0;
    await user.save();

    const resendKey = process.env.RESEND_API_KEY;
    const resendFrom = process.env.RESEND_FROM || process.env.EMAIL_FROM;
    if (resendKey && resendFrom) {
      await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: resendFrom,
          to: [email],
          subject: 'Your TheLaventra password reset code',
          html: `<p>Your 6-digit password reset code is <strong>${code}</strong>. It expires in 10 minutes.</p>`,
        }),
        signal: AbortSignal.timeout(10000),
      }).catch(() => {});
    } else if (process.env.NODE_ENV !== 'production') {
      devCode = code;
    }
  }

  res.status(200).json({
    success: true,
    message: 'If an account exists with this email, a 6-digit reset code has been sent.',
    data: {
      expiresInMinutes: 10,
      ...(devCode ? { devCode } : {}),
    },
    timestamp: new Date().toISOString(),
  });
});

const resetPassword = asyncHandler(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const otp = String(req.body.otp || '').trim();
  const newPassword = String(req.body.newPassword || '');

  const user = await User.findOne({ email }).select(
    '+resetPasswordOtpHash +resetPasswordExpiresAt +resetPasswordAttempts',
  );

  if (
    !user ||
    !user.resetPasswordOtpHash ||
    !user.resetPasswordExpiresAt ||
    user.resetPasswordExpiresAt.getTime() < Date.now()
  ) {
    throw new ApiError(400, 'RESET_CODE_EXPIRED', 'Reset code is invalid or has expired.');
  }

  if ((user.resetPasswordAttempts || 0) >= 5) {
    throw new ApiError(429, 'TOO_MANY_ATTEMPTS', 'Too many failed attempts. Request a new reset code.');
  }

  if (hashToken(otp) !== user.resetPasswordOtpHash) {
    user.resetPasswordAttempts = (user.resetPasswordAttempts || 0) + 1;
    await user.save();
    throw new ApiError(400, 'INVALID_RESET_CODE', 'Incorrect 6-digit reset code.');
  }

  const hashed = await bcrypt.hash(newPassword, 10);
  user.password = hashed;
  user.passwordHash = hashed;
  user.resetPasswordOtpHash = undefined;
  user.resetPasswordExpiresAt = undefined;
  user.resetPasswordAttempts = 0;
  user.refreshTokenHash = undefined;
  await user.save();

  res.status(200).json({
    success: true,
    message: 'Password reset successfully. You can now sign in with your new password.',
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
  forgotPassword,
  resetPassword,
  updatebyID,
  getAllUsers,
  deletebyId,
  refreshSession,
  logout,
  getMe,
};
