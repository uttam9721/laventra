const mongoose = require('mongoose');
const { MEMBERSHIP_TIERS } = require('../constants/enums');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, trim: true },
    dialCode: { type: String, trim: true, default: '+91' },
    phone: { type: String, trim: true },
    e164Phone: { type: String, unique: true, sparse: true, index: true },
    email: { type: String, trim: true, lowercase: true, unique: true, sparse: true, index: true },
    password: { type: String, select: false },
    passwordHash: { type: String, select: false },
    isPhoneVerified: { type: Boolean, default: false },
    isEmailVerified: { type: Boolean, default: false },
    role: { type: String, enum: ['user', 'admin'], default: 'user' },
    isSuspended: { type: Boolean, default: false },
    refreshTokenHash: { type: String, select: false },
    resetPasswordOtpHash: { type: String, select: false },
    resetPasswordExpiresAt: { type: Date, select: false },
    resetPasswordAttempts: { type: Number, default: 0, select: false },
    lastLoginAt: { type: Date },
    twoFactorEnabled: { type: Boolean, default: false },
    twoFactorSecret: { type: String, select: false },
    twoFactorTempSecret: { type: String, select: false },
    twoFactorVerifiedAt: { type: Date },
    twoFactorLastStep: { type: Number, select: false },
    twoFactorRecoveryCodes: { type: [String], default: [], select: false },
    subscriptionTier: {
      type: String,
      trim: true,
      lowercase: true,
      default: 'free',
    },
    subscriptionStatus: {
      type: String,
      enum: ['free', 'active', 'expired', 'cancelled'],
      default: 'free',
    },
    subscriptionBilling: {
      type: String,
      enum: ['monthly', 'weekly', 'annual'],
      default: 'monthly',
    },
    subscriptionActivatedAt: { type: Date },
    subscriptionExpiresAt: { type: Date },
    subscriptionCanceledAt: { type: Date },
    subscriptionUsage: {
      dailyDateKey: { type: String, default: '' },
      dailyLikesCount: { type: Number, default: 0, min: 0 },
      dailyInterestsCount: { type: Number, default: 0, min: 0 },
      dailySuperLikesCount: { type: Number, default: 0, min: 0 },
      dailyBoostsCount: { type: Number, default: 0, min: 0 },
      dailyRewindsCount: { type: Number, default: 0, min: 0 },
      dailyLikesResetAt: { type: Date, default: Date.now },
      cycleStartAt: { type: Date, default: Date.now },
      cycleEndAt: { type: Date },
      superLikesUsed: { type: Number, default: 0, min: 0 },
      boostsUsed: { type: Number, default: 0, min: 0 },
      history: {
        type: [
          new mongoose.Schema(
            {
              action: { type: String, required: true },
              tier: { type: String },
              at: { type: Date, default: Date.now },
              meta: { type: mongoose.Schema.Types.Mixed },
            },
            { _id: false },
          ),
        ],
        default: [],
      },
    },
    privacy: {
      profileVisible: { type: Boolean, default: true },
      photoPrivacy: {
        type: String,
        enum: ['everyone', 'matches_only', 'on_request'],
        default: 'everyone',
      },
      hidePhoneNumber: { type: Boolean, default: true },
    },
    notificationPrefs: {
      pushEnabled: { type: Boolean, default: true },
      newInterests: { type: Boolean, default: true },
      superLikes: { type: Boolean, default: true },
      acceptedInterests: { type: Boolean, default: true },
      messages: { type: Boolean, default: true },
      profileViews: { type: Boolean, default: true },
      subscriptionExpiry: { type: Boolean, default: true },
    },
    fcmTokens: {
      type: [
        new mongoose.Schema(
          {
            token: { type: String, required: true, trim: true },
            platform: { type: String, enum: ['web', 'android', 'ios'], default: 'web' },
            deviceId: { type: String, trim: true, default: '' },
            createdAt: { type: Date, default: Date.now },
            updatedAt: { type: Date, default: Date.now },
          },
          { _id: false },
        ),
      ],
      default: [],
    },
    themePreference: {
      type: String,
      enum: ['light', 'dark', 'system'],
      default: 'light',
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model('User', userSchema);
