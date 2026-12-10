import mongoose from 'mongoose';

const { Schema, model } = mongoose;

const videoViewSchema = new Schema({
  videoId: { type: Schema.Types.ObjectId, ref: 'Video', required: true, index: true },
  viewerKey: { type: String, required: true }, // userId או IP Hash עבור אורחים
  createdAt: { type: Date, default: Date.now, expires: 1800 } // TTL של 30 דקות
}, { timestamps: { createdAt: true, updatedAt: false } });

videoViewSchema.index({ videoId: 1, viewerKey: 1 }, { unique: true });

export default model('VideoView', videoViewSchema);