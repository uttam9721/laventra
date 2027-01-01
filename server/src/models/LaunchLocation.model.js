const mongoose = require('mongoose');

const activationHistorySchema = new mongoose.Schema(
  {
    action: {
      type: String,
      enum: ['created', 'activated', 'deactivated', 'approved', 'rejected', 'updated'],
      required: true,
    },
    byAdminEmail: { type: String, trim: true, default: 'system' },
    reason: { type: String, trim: true, default: '' },
    at: { type: Date, default: Date.now },
  },
  { _id: false },
);

const launchLocationSchema = new mongoose.Schema(
  {
    stateName: { type: String, required: true, trim: true, index: true },
    stateCode: { type: String, required: true, trim: true, uppercase: true, index: true },
    stateAliases: { type: [String], default: [] },
    cityName: { type: String, required: true, trim: true },
    cityId: { type: String, required: true, trim: true, lowercase: true, unique: true, index: true },
    cityAliases: { type: [String], default: [] },
    latitude: { type: Number, required: true, min: -90, max: 90 },
    longitude: { type: Number, required: true, min: -180, max: 180 },
    location: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: { type: [Number], required: true }, // [longitude, latitude]
    },
    isActive: { type: Boolean, default: true, index: true },
    category: {
      type: String,
      enum: ['PRIMARY_LAUNCH', 'HIMACHAL_LAUNCH', 'PUNJAB_NEAR_HIMACHAL', 'CHANDIGARH_LAUNCH'],
      required: true,
      index: true,
    },
    distanceFromHpKm: { type: Number, default: null },
    geoVerificationStatus: {
      type: String,
      enum: ['verified', 'pending_review', 'rejected', 'explicit_override'],
      default: 'verified',
      index: true,
    },
    geoSource: {
      type: String,
      trim: true,
      default: 'WGS84 Haversine minimum distance to Himachal Pradesh boundary polygon',
    },
    activationHistory: { type: [activationHistorySchema], default: [] },
  },
  { timestamps: true },
);

launchLocationSchema.index({ stateCode: 1, isActive: 1 });
launchLocationSchema.index({ location: '2dsphere' });

module.exports = mongoose.model('LaunchLocation', launchLocationSchema);
