const mongoose = require('mongoose');

const adminConfigSchema = new mongoose.Schema(
  {
    key: { type: String, unique: true, default: 'default' },
    plans: {
      type: [
        new mongoose.Schema(
          {
            id: String,
            name: String,
            tagline: String,
            price: String,
            weeklyPrice: String,
            durationLabel: String,
            badge: String,
            hidden: { type: Boolean, default: false },
            features: [String],
            limits: { type: mongoose.Schema.Types.Mixed, default: {} },
          },
          { _id: false },
        ),
      ],
      default: [],
    },
    coupons: {
      type: [
        {
          code: String,
          discount: String,
          expires: String,
          expiresAt: { type: Date, default: null },
          usageLimit: { type: Number, default: null },
          usedCount: { type: Number, default: 0 },
          status: String,
        },
      ],
      default: [],
    },
    contentItems: {
      type: [
        new mongoose.Schema(
          {
            id: String,
            item: String,
            type: { type: String },
            updated: String,
            body: String,
            imageUrl: { type: String, default: '' },
          },
          { _id: false },
        ),
      ],
      default: [
        { id: 'c-1', item: 'Homepage hero', type: 'Banner', updated: 'Today', body: 'Rishta wahi, jo dil se jude.' },
        { id: 'c-2', item: 'Success stories', type: 'Page', updated: '18 Dec', body: 'Verified Indian couples who met on thelaventra.' },
        { id: 'c-3', item: 'Privacy policy', type: 'Legal', updated: '2 Dec', body: 'Your rishta search is personal and protected.' },
        { id: 'c-4', item: 'Terms of use', type: 'Legal', updated: '2 Dec', body: 'Family-first guidelines for genuine matrimonial profiles.' },
        { id: 'c-5', item: 'Welcome SMS', type: 'Template', updated: '28 Nov', body: 'Welcome to thelaventra! Complete your profile to get matches.' },
        { id: 'c-6', item: 'Match alert email', type: 'Template', updated: '20 Nov', body: 'You have a new compatible match waiting on thelaventra.' },
      ],
    },
    roles: {
      type: [
        {
          id: String,
          admin: String,
          role: String,
          twoFa: String,
          access: String,
        },
      ],
      default: [
        { id: 'adm-1', admin: 'Owner', role: 'Super admin', twoFa: 'On', access: 'Full' },
        { id: 'adm-2', admin: 'Moderator 1', role: 'Moderator', twoFa: 'On', access: 'Reports, Verification' },
        { id: 'adm-3', admin: 'Support 1', role: 'Support', twoFa: 'On', access: 'Users (view)' },
        { id: 'adm-4', admin: 'Finance 1', role: 'Finance', twoFa: 'On', access: 'Payments, Plans' },
      ],
    },
    settings: {
      requireIdForChat: { type: Boolean, default: true },
      hidePhonesUntilMutual: { type: Boolean, default: true },
      auditAdminActions: { type: Boolean, default: true },
      locationRestrictionEnabled: { type: Boolean, default: true },
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model('AdminConfig', adminConfigSchema);
