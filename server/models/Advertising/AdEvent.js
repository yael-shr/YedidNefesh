import mongoose from 'mongoose';

const { Schema, model } = mongoose;

const adEventSchema = new Schema({
  campaignId: { type: Schema.Types.ObjectId, ref: 'Campaign', required: true, index: true },
  userId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
  eventType: { type: String, enum: ['impression', 'click'], required: true },
  cost: { type: Number, required: true }
}, { timestamps: { createdAt: true, updatedAt: false } });

adEventSchema.index({ campaignId: 1, eventType: 1, createdAt: -1 });

export default model('AdEvent', adEventSchema);
