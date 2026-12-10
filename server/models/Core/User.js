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
  hasBusinessProfile: { type: Boolean, default: false }, // מציין אם המשתמש מוגדר גם כמפרסם
  preferredCategories: [{ type: Schema.Types.ObjectId, ref: 'Category' }],
  lastVideoDeletedAt: { type: Date, default: null }, // תאריך מחיקת סרטון אחרונה ע"י המשתמש
  violationsCount: { type: Number, default: 0, min: 0 }, // מונה הפרות כללי הקהילה
  isAccountBlocked: { type: Boolean, default: false, index: true },
  blockedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null }, // הרשאת Admin בלבד
  blockReasonDetails: { type: String, default: null },
  blockedTimestamp: { type: Date, default: null },
  deletedAt: { type: Date, default: null, index: true }
}, { timestamps: true });

export default model('User', userSchema);