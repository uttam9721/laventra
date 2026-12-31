const mongoose = require('mongoose');
const { NOTIFICATION_TYPES } = require('../constants/enums');

const notificationSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: { type: String, enum: NOTIFICATION_TYPES, required: true },
    title: { type: String, required: true, trim: true },
    body: { type: String, required: true, trim: true },
    profileId: { type: mongoose.Schema.Types.ObjectId, ref: 'Profile' },
    read: { type: Boolean, default: false },
    meta: { type: mongoose.Schema.Types.Mixed },
    expiryPeriodKey: { type: String, trim: true },
    deliveryStatus: {
      type: String,
      enum: ['pending', 'sent', 'partial', 'failed', 'skipped', 'superseded'],
      default: 'pending',
    },
    pushSentAt: { type: Date },
    pushSuccessCount: { type: Number, default: 0 },
    pushFailureCount: { type: Number, default: 0 },
    pushError: { type: String, trim: true },
  },
  { timestamps: true },
);

notificationSchema.index(
  { userId: 1, type: 1, expiryPeriodKey: 1 },
  {
    unique: true,
    partialFilterExpression: { expiryPeriodKey: { $type: 'string' } },
  },
);

module.exports = mongoose.model('Notification', notificationSchema);
