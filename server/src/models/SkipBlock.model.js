const mongoose = require('mongoose');

const skipBlockSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    profileId: { type: mongoose.Schema.Types.ObjectId, ref: 'Profile', required: true },
    action: { type: String, enum: ['skip', 'block', 'report'], required: true },
    reason: { type: String, trim: true },
    status: { type: String, enum: ['Open', 'In review', 'Resolved', 'Rejected'], default: 'Open' },
  },
  { timestamps: true },
);

skipBlockSchema.index({ userId: 1, profileId: 1, action: 1 }, { unique: true });

module.exports = mongoose.model('SkipBlock', skipBlockSchema);
