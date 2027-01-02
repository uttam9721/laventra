import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { env } from '../config/env.js';
import { asyncHandler, ApiError } from '../middlewares/error.middleware.js';
import { ChatThread, Message } from '../models/Chat.model.js';
import Interest from '../models/Interest.model.js';
import Notification from '../models/Notification.model.js';
import OtpSession from '../models/OtpSession.model.js';
import Profile from '../models/Profile.model.js';
import Shortlist from '../models/Shortlist.model.js';
import SkipBlock from '../models/SkipBlock.model.js';
import User from '../models/User.model.js';
import {
  hashToken,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from '../services/token.service.js';
import * as emailService from '../services/email.service.js';
import { syncAndEvaluateSubscription } from '../services/subscription.service.js';

function formatE164(dialCode = '+91', phone = '') {
  const cleanDial = String(dialCode).trim().startsWith('+')
    ? String(dialCode).trim()
    : `+${String(dialCode).replace(/\D/g, '')}`;
  const cleanPhone = String(phone).replace(/\D/g, '');
  return `${cleanDial}${cleanPhone}`;
}

function maskEmail(email) {
  const [local = '', domain = ''] = String(email || '').split('@');
  if (!domain) return email;
  const visible = local.slice(0, 2);
  return `${visible}***@${domain}`;
}

async function verifyEmailOtpSession(email, otp) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanOtp = String(otp || '').trim();
  const session = await OtpSession.findOne({
    email: cleanEmail,
    channel: 'resend_email',
  }).sort({ createdAt: -1 });

  if (!session || session.expiresAt.getTime() < Date.now()) {
    throw new ApiError(400, 'OTP_EXPIRED', 'OTP has expired or was not requested. Please request a new one.');
  }

  if ((session.attempts || 0) >= 5) {
    throw new ApiError(429, 'TOO_MANY_ATTEMPTS', 'Too many failed OTP attempts. Please request a new OTP.');
  }

  if (hashToken(`${cleanEmail}:${cleanOtp}`) !== session.otpHash) {
    session.attempts = (session.attempts || 0) + 1;
    await session.save();
    throw new ApiError(400, 'INVALID_OTP', 'Incorrect OTP. Please check your email and try again.');
  }

  await OtpSession.deleteMany({ email: cleanEmail, channel: 'resend_email' });
  return true;
}

const sendEmailOtp = asyncHandler(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const { intent = 'login', phone, dialCode = '+91' } = req.body;

  if (intent === 'register') {
    const existingEmail = await User.findOne({ email }).select('_id');
    if (existingEmail) {
      throw new ApiError(409, 'EMAIL_EXISTS', 'An account with this email already exists. Please login.');
    }
    if (phone) {
      const e164Phone = formatE164(dialCode, phone);
      const existingPhone = await User.findOne({ $or: [{ e164Phone }, { phone }] }).select('_id');
      if (existingPhone) {
        throw new ApiError(409, 'PHONE_EXISTS', 'An account with this mobile number already exists. Please login.');
      }
    }
  } else if (intent === 'login' || intent === 'reset') {
    const existingUser = await User.findOne({ email }).select('_id isSuspended');
    if (!existingUser) {
      throw new ApiError(404, 'ACCOUNT_NOT_FOUND', 'No account found with this email. Please register first.');
    }
    if (existingUser.isSuspended) {
      throw new ApiError(403, 'ACCOUNT_SUSPENDED', 'This account has been suspended.');
    }
  }

  const maskedEmail = maskEmail(email);
  const recentSession = await OtpSession.findOne({
    email,
    channel: 'resend_email',
  })
    .sort({ createdAt: -1 })
    .select('createdAt expiresAt')
    .lean();

  if (
    recentSession &&
    recentSession.createdAt &&
    Date.now() - new Date(recentSession.createdAt).getTime() < 15000 &&
    recentSession.expiresAt &&
    new Date(recentSession.expiresAt).getTime() > Date.now()
  ) {
    return res.status(200).json({
      success: true,
      data: {
        otpSent: true,
        email,
        maskedEmail,
        expiresInSeconds: env.OTP_TTL_SECONDS,
        channel: 'resend_email',
        deduplicated: true,
      },
      message: `OTP sent to ${maskedEmail}`,
      timestamp: new Date().toISOString(),
    });
  }

  const otp = String(crypto.randomInt(100000, 1000000));
  await OtpSession.deleteMany({ email, channel: 'resend_email' });
  await OtpSession.create({
    email,
    intent,
    otpHash: hashToken(`${email}:${otp}`),
    channel: 'resend_email',
    attempts: 0,
    expiresAt: new Date(Date.now() + env.OTP_TTL_SECONDS * 1000),
  });

  await emailService.sendOtpEmail(email, otp, intent);

  res.status(200).json({
    success: true,
    data: {
      otpSent: true,
      email,
      maskedEmail,
      expiresInSeconds: env.OTP_TTL_SECONDS,
      channel: 'resend_email',
    },
    message: `OTP sent to ${maskedEmail}`,
    timestamp: new Date().toISOString(),
  });
});

const verifyEmailOtp = asyncHandler(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const otp = String(req.body.otp || '').trim();
  const { intent = 'login' } = req.body;

  if (intent === 'register') {
    const session = await OtpSession.findOne({
      email,
      channel: 'resend_email',
    }).sort({ createdAt: -1 });

    if (!session || session.expiresAt.getTime() < Date.now()) {
      throw new ApiError(400, 'OTP_EXPIRED', 'OTP has expired or was not requested. Please request a new one.');
    }
    if ((session.attempts || 0) >= 5) {
      throw new ApiError(429, 'TOO_MANY_ATTEMPTS', 'Too many failed OTP attempts. Please request a new OTP.');
    }
    if (hashToken(`${email}:${otp}`) !== session.otpHash) {
      session.attempts = (session.attempts || 0) + 1;
      await session.save();
      throw new ApiError(400, 'INVALID_OTP', 'Incorrect OTP. Please check your email and try again.');
    }

    return res.status(200).json({
      success: true,
      data: { verified: true, email },
      message: 'Email OTP verified successfully',
      timestamp: new Date().toISOString(),
    });
  }

  const user = await User.findOne({ email });
  if (!user) {
    throw new ApiError(404, 'ACCOUNT_NOT_FOUND', 'No account found with this email. Please register first.');
  }
  if (user.isSuspended) {
    throw new ApiError(403, 'ACCOUNT_SUSPENDED', 'This account has been suspended.');
  }

  await verifyEmailOtpSession(email, otp);

  user.isEmailVerified = true;
  user.lastLoginAt = new Date();

  let profile = await Profile.findOne({ userId: user._id });
  if (!profile) {
    profile = await Profile.create({
      userId: user._id,
      fullName: user.name || 'Member',
      email: user.email,
      ...(user.phone ? { phone: user.phone } : {}),
      onboardingCompleted: false,
    });
  }

  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);
  user.refreshTokenHash = hashToken(refreshToken);
  await user.save();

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
        verifiedVia: 'resend_email',
        onboardingCompleted: Boolean(profile?.onboardingCompleted),
      },
      hasCompletedProfile: Boolean(profile?.onboardingCompleted),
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
  const [{ user: freshUser, snapshot }, profile] = await Promise.all([
    syncAndEvaluateSubscription(req.user._id),
    Profile.findOne({ userId: req.user._id }),
  ]);
  res.status(200).json({
    success: true,
    data: {
      user: {
        id: String(freshUser._id),
        phone: freshUser.phone,
        dialCode: freshUser.dialCode,
        subscriptionTier: snapshot.tier,
        subscriptionStatus: snapshot.status,
        subscriptionBilling: snapshot.billing,
        subscriptionActivatedAt: snapshot.activatedAt,
        subscriptionExpiresAt: snapshot.expiresAt,
        subscriptionCanceledAt: snapshot.canceledAt,
        subscription: snapshot,
        privacy: freshUser.privacy,
        notificationPrefs: freshUser.notificationPrefs,
        themePreference: freshUser.themePreference,
      },
      profile,
      devMode: env.NODE_ENV !== 'production',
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
  const { name, fullName, email, password, phone, dialCode = '+91', otp } = req.body;
  const resolvedName = (name || fullName || '').trim();
  const e164Phone = phone ? formatE164(dialCode, phone) : undefined;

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

  let isEmailVerified = false;
  if (otp) {
    await verifyEmailOtpSession(email, otp);
    isEmailVerified = true;
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  const user = await User.create({
    name: resolvedName,
    email,
    password: hashedPassword,
    passwordHash: hashedPassword,
    isEmailVerified,
    ...(phone ? { phone, dialCode, e164Phone } : {}),
    lastLoginAt: new Date(),
  });

  // Remove any orphan profile with the same email or phone (e.g. from a previously deleted user)
  const orphanProfile = await Profile.findOne({
    $or: [{ email }, ...(phone ? [{ phone }] : [])],
  }).select('userId');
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
  const user = await User.findOne({ email })
    .select('+password +passwordHash -subscriptionUsage.history -fcmTokens')
    .lean();
  if (!user) {
    throw new ApiError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
  }

  const validPassword = await verifyPassword(password, user.password || user.passwordHash);
  if (!validPassword) {
    throw new ApiError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
  }

  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);
  const refreshTokenHash = hashToken(refreshToken);

  const [, profile] = await Promise.all([
    User.updateOne(
      { _id: user._id },
      { $set: { lastLoginAt: new Date(), refreshTokenHash } },
    ),
    Profile.findOne({ userId: user._id })
      .select('-liveSelfiePhoto')
      .lean(),
  ]);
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

async function findUserByResetInput({ email, phone, dialCode = '+91', identifier }) {
  const rawIdentifier = String(identifier || '').trim();
  const cleanEmail = String(email || (rawIdentifier.includes('@') ? rawIdentifier : '')).trim().toLowerCase();
  const cleanPhone = String(phone || (!rawIdentifier.includes('@') ? rawIdentifier.replace(/\D/g, '').slice(-10) : '')).trim();

  if (cleanPhone && /^\d{8,12}$/.test(cleanPhone)) {
    const e164Phone = formatE164(dialCode, cleanPhone);
    return User.findOne({ $or: [{ e164Phone }, { phone: cleanPhone }] }).select(
      '+resetPasswordExpiresAt',
    );
  }
  if (cleanEmail) {
    return User.findOne({ email: cleanEmail }).select('+resetPasswordExpiresAt');
  }
  return null;
}

const forgotPassword = asyncHandler(async (req, res) => {
  const { email, phone, dialCode = '+91', identifier } = req.body;
  const user = await findUserByResetInput({ email, phone, dialCode, identifier });

  if (!user) {
    throw new ApiError(404, 'ACCOUNT_NOT_FOUND', 'No account found with that email or mobile number.');
  }
  if (user.isSuspended) {
    throw new ApiError(403, 'ACCOUNT_SUSPENDED', 'This account has been suspended.');
  }
  if (!user.email) {
    throw new ApiError(400, 'EMAIL_REQUIRED', 'No registered email address is associated with this account.');
  }

  if (
    user.resetPasswordExpiresAt &&
    user.resetPasswordExpiresAt.getTime() - 10 * 60 * 1000 > Date.now() - 15000
  ) {
    return res.status(200).json({
      success: true,
      message: 'A 6-digit reset code has been sent to your registered email.',
      data: {
        via: 'email',
        expiresInMinutes: 10,
        deduplicated: true,
      },
      timestamp: new Date().toISOString(),
    });
  }

  const code = String(crypto.randomInt(100000, 1000000));
  user.resetPasswordOtpHash = hashToken(code);
  user.resetPasswordExpiresAt = new Date(Date.now() + 10 * 60 * 1000);
  user.resetPasswordAttempts = 0;
  await user.save();

  if (env.RESEND_API_KEY && user.email) {
    await emailService.sendOtpEmail(user.email, code, 'reset');
  } else if (process.env.NODE_ENV !== 'production') {
    console.warn(`[auth.controller] Reset OTP for ${user.email}: ${code}`);
  }

  res.status(200).json({
    success: true,
    message: 'A 6-digit reset code has been sent to your registered email.',
    data: {
      via: 'email',
      expiresInMinutes: 10,
    },
    timestamp: new Date().toISOString(),
  });
});

const resetPassword = asyncHandler(async (req, res) => {
  const { email, phone, dialCode = '+91', identifier } = req.body;
  const otp = String(req.body.otp || '').trim();
  const newPassword = String(req.body.newPassword || '');

  const rawIdentifier = String(identifier || '').trim();
  const cleanEmail = String(email || (rawIdentifier.includes('@') ? rawIdentifier : '')).trim().toLowerCase();
  const cleanPhone = String(phone || (!rawIdentifier.includes('@') ? rawIdentifier.replace(/\D/g, '').slice(-10) : '')).trim();

  let user = null;
  if (cleanPhone && /^\d{8,12}$/.test(cleanPhone)) {
    const e164Phone = formatE164(dialCode, cleanPhone);
    user = await User.findOne({ $or: [{ e164Phone }, { phone: cleanPhone }] }).select(
      '+resetPasswordOtpHash +resetPasswordExpiresAt +resetPasswordAttempts',
    );
  } else if (cleanEmail) {
    user = await User.findOne({ email: cleanEmail }).select(
      '+resetPasswordOtpHash +resetPasswordExpiresAt +resetPasswordAttempts',
    );
  }

  if (!user) {
    throw new ApiError(404, 'ACCOUNT_NOT_FOUND', 'No account found with that mobile number or email.');
  }

  if (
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
    throw new ApiError(400, 'INVALID_RESET_CODE', 'Incorrect reset code.');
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

export {
  sendEmailOtp,
  verifyEmailOtp,
  registerUser,
  loginUser,
  registerUser as registerWithEmail,
  loginUser as loginWithEmail,
  forgotPassword,
  resetPassword,
  updatebyID,
  getAllUsers,
  deletebyId,
  refreshSession,
  logout,
  getMe,
};