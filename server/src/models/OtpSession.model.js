const mongoose = require('mongoose');

const otpSessionSchema = new mongoose.Schema(
  {
    e164Phone: { type: String, index: true },
    email: { type: String, trim: true, lowercase: true, index: true },
    intent: { type: String, enum: ['register', 'login', 'reset'] },
    otpHash: { type: String },
    channel: {
      type: String,
      enum: ['twilio_verify', 'twilio_sms', 'dev_fallback', 'resend_email'],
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
