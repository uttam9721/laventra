const mongoose = require('mongoose');

const boostSessionSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    startedAt: { type: Date, required: true, default: Date.now },
    expiresAt: { type: Date, required: true, index: true },
    durationMinutes: { type: Number, required: true, default: 30 },
    status: {
      type: String,
      enum: ['active', 'expired', 'cancelled'],
      default: 'active',
      index: true,
    },
    tierAtActivation: { type: String, trim: true, default: 'free' },
  },
  { timestamps: true },
);

boostSessionSchema.index({ userId: 1, status: 1, expiresAt: -1 });

module.exports = mongoose.model('BoostSession', boostSessionSchema);
