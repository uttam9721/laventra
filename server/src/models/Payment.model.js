const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    tier: { type: String, required: true, trim: true, lowercase: true },
    billing: { type: String, enum: ['monthly', 'weekly', 'annual'], default: 'monthly' },
    amountInr: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'INR' },
    orderId: { type: String, required: true, unique: true, sparse: true, index: true },
    cfOrderId: { type: String },
    paymentSessionId: { type: String },
    couponCode: { type: String },
    gatewayStatus: { type: String },
    webhookProcessedAt: { type: Date },
    status: {
      type: String,
      enum: ['requires_payment_method', 'processing', 'succeeded', 'failed'],
      default: 'requires_payment_method',
    },
    mode: {
      type: String,
      enum: ['cashfree_live', 'cashfree_test_fallback'],
      default: 'cashfree_test_fallback',
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model('Payment', paymentSchema);
