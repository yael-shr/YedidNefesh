import mongoose from 'mongoose';

const { Schema, model } = mongoose;

const channelSchema = new Schema({
  ownerId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
  name: { type: String, required: true, unique: true, trim: true, minlength: 3, maxlength: 50 },
  description: { type: String, maxlength: 2000, default: '' },
  avatarUrl: { type: String, default: '' },
  bannerUrl: { type: String, default: '' },
  followersCount: { type: Number, default: 0, min: 0 },
  totalViews: { type: Number, default: 0, min: 0 },
  popularityScore: { type: Number, default: 0, index: -1 },
  isBlocked: { type: Boolean, default: false, index: true },
  blockedReason: { type: String, default: null },
  deletedAt: { type: Date, default: null, index: true }
}, { timestamps: true });

channelSchema.index({ name: 'text', description: 'text' });

export default model('Channel', channelSchema);