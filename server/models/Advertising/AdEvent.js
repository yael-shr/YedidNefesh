// AdEvent.js
import mongoose from 'mongoose';
const adEventSchema = new mongoose.Schema({
  campaignId: { type: mongoose.Schema.Types.ObjectId, ref: 'Campaign', required: true, index: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  eventType: { type: String, enum: ['impression', 'click'], required: true },
  cost: { type: Number, required: true }
}, { timestamps: { createdAt: true, updatedAt: false } });
export const AdEvent = mongoose.model('AdEvent', adEventSchema);