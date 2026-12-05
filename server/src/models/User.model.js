const mongoose = require('mongoose');
const { MEMBERSHIP_TIERS } = require('../constants/enums');

const userSchema = new mongoose.Schema(
  {
    dialCode: { type: String, required: true, trim: true, default: '+91' },
    phone: { type: String, required: true, trim: true },
    e164Phone: { type: String, required: true, unique: true, index: true },
    isPhoneVerified: { type: Boolean, default: false },
    refreshTokenHash: { type: String, select: false },
    lastLoginAt: { type: Date },
    subscriptionTier: {
      type: String,
      enum: MEMBERSHIP_TIERS,
      default: 'free',
    },
    subscriptionActivatedAt: { type: Date },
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
      acceptedInterests: { type: Boolean, default: true },
      messages: { type: Boolean, default: true },
      profileViews: { type: Boolean, default: true },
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
