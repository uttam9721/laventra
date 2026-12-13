const mongoose = require('mongoose');

const profileViewSchema = new mongoose.Schema(
  {
    viewerUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    targetProfileId: { type: mongoose.Schema.Types.ObjectId, ref: 'Profile', required: true, index: true },
  },
  { timestamps: true },
);

profileViewSchema.index({ viewerUserId: 1, targetProfileId: 1 }, { unique: true });

module.exports = mongoose.model('ProfileView', profileViewSchema);
