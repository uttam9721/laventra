import mongoose from 'mongoose';
import { INTEREST_STATUSES } from '../constants/enums.js';

const interestSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    profileId: { type: mongoose.Schema.Types.ObjectId, ref: 'Profile', required: true },
    direction: { type: String, enum: ['sent', 'received'], required: true },
    status: { type: String, enum: INTEREST_STATUSES, default: 'pending' },
    isSuperLike: { type: Boolean, default: false },
    note: { type: String, trim: true, maxlength: 300 },
  },
  { timestamps: true },
);

interestSchema.index({ userId: 1, profileId: 1, direction: 1 }, { unique: true });

export default mongoose.model('Interest', interestSchema);