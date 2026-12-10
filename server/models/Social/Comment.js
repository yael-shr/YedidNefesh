import mongoose from 'mongoose';

const { Schema, model } = mongoose;

const commentSchema = new Schema({
  videoId: { type: Schema.Types.ObjectId, ref: 'Video', required: true, index: true },
  authorId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  parentCommentId: { type: Schema.Types.ObjectId, ref: 'Comment', default: null, index: true },
  text: { type: String, required: true, maxlength: 1000, trim: true },
  taggedUserIds: [{ type: Schema.Types.ObjectId, ref: 'User' }], // תיוג חברים בתגובה
  likesCount: { type: Number, default: 0, min: 0 },
  deletedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null }, // מזהה המוחק (אדמין או המשתמש עצמו)
  moderationReason: { type: String, default: null }, // סיבת המחיקה/חסימה ע"י Admin
  deletedAt: { type: Date, default: null, index: true }
}, { timestamps: true });

commentSchema.index({ videoId: 1, parentCommentId: 1, createdAt: -1 });

export default model('Comment', commentSchema);