import mongoose from 'mongoose';

const { Schema, model } = mongoose;

const channelSchema = new Schema({
  ownerId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
  name: { type: String, required: true, unique: true, trim: true, minlength: 3, maxlength: 50 },
  description: { type: String, maxlength: 2000, default: '' },
  avatarUrl: { type: String, default: '' },
  bannerUrl: { type: String, default: '' }, // תמונת באנר של הערוץ
  followersCount: { type: Number, default: 0, min: 0 },
  totalViews: { type: Number, default: 0, min: 0 },
  popularityScore: { type: Number, default: 0, index: -1 }, // מחושב ע"י השרת: (views*1 + likes*3 + comments*5)
  isBlocked: { type: Boolean, default: false, index: true }, // חסימת ערוץ ע"י Admin בלבד
  blockedReason: { type: String, default: null },
  deletedAt: { type: Date, default: null, index: true } // מחיקת ערוץ ע"י Admin בלבד
}, { timestamps: true });

channelSchema.index({ name: 'text', description: 'text' });

export default model('Channel', channelSchema);