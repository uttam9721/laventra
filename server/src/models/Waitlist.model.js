const mongoose = require('mongoose');

const waitlistSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 160 },
    state: { type: String, required: true, trim: true, maxlength: 80 },
    city: { type: String, required: true, trim: true, maxlength: 80 },
    normalizedCity: { type: String, required: true, trim: true, lowercase: true },
    notified: { type: Boolean, default: false },
  },
  { timestamps: true },
);

waitlistSchema.index({ email: 1, normalizedCity: 1 }, { unique: true });
waitlistSchema.index({ state: 1, city: 1 });

module.exports = mongoose.model('Waitlist', waitlistSchema);
