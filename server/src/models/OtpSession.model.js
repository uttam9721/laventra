const mongoose = require('mongoose');

const otpSessionSchema = new mongoose.Schema(
  {
    e164Phone: { type: String, required: true, index: true },
    otpHash: { type: String },
    channel: {
      type: String,
      enum: ['twilio_verify', 'twilio_sms', 'dev_fallback'],
      required: true,
    },
    attempts: { type: Number, default: 0 },
    expiresAt: {
      type: Date,
      required: true,
      index: { expireAfterSeconds: 0 },
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model('OtpSession', otpSessionSchema);
