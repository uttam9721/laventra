const mongoose = require('mongoose');

const deletedAccountArchiveSchema = new mongoose.Schema(
  {
    originalUserId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
    originalProfileId: { type: mongoose.Schema.Types.ObjectId, default: null, index: true },
    name: { type: String, trim: true, default: '' },
    email: { type: String, trim: true, lowercase: true, default: '', index: true },
    phone: { type: String, trim: true, default: '', index: true },
    dialCode: { type: String, trim: true, default: '+91' },
    subscriptionTier: { type: String, trim: true, default: 'free' },
    gender: { type: String, trim: true, default: '' },
    age: { type: Number, default: null },
    city: { type: String, trim: true, default: '' },
    state: { type: String, trim: true, default: '' },
    community: { type: String, trim: true, default: '' },
    verificationStatus: { type: String, trim: true, default: 'unverified' },
    userSnapshot: { type: mongoose.Schema.Types.Mixed, default: {} },
    profileSnapshot: { type: mongoose.Schema.Types.Mixed, default: null },
    deletedBy: { type: String, enum: ['self', 'admin'], default: 'self' },
    reason: { type: String, trim: true, default: '' },
    deletedAt: { type: Date, default: Date.now, index: true },
  },
  { timestamps: true },
);

deletedAccountArchiveSchema.index({ deletedAt: -1 });

module.exports = mongoose.model('DeletedAccountArchive', deletedAccountArchiveSchema);
