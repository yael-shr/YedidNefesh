import mongoose from 'mongoose';

const { Schema, model } = mongoose;

const userSchema = new Schema({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  username: { type: String, required: true, unique: true, minlength: 3, maxlength: 30, trim: true },
  passwordHash: { type: String, required: true, select: false },
  displayName: { type: String, required: true, trim: true },
  avatarUrl: { type: String, default: '' },
  bio: { type: String, maxlength: 500, default: '' },
  roles: {
    type: [{ type: String, enum: ['user', 'admin'] }],
    default: ['user']
  },
  resetPasswordToken: { type: String, default: null, select: false },
  resetPasswordExpires: { type: Date, default: null, select: false },
  hasBusinessProfile: { type: Boolean, default: false },
  preferredCategories: [{ type: Schema.Types.ObjectId, ref: 'Category' }],
  lastVideoDeletedAt: { type: Date, default: null },
  violationsCount: { type: Number, default: 0, min: 0 },
  isAccountBlocked: { type: Boolean, default: false, index: true },
  blockedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
  blockReasonDetails: { type: String, default: null },
  blockedTimestamp: { type: Date, default: null },
  deletedAt: { type: Date, default: null, index: true }
  
}, { timestamps: true });

export default model('User', userSchema);