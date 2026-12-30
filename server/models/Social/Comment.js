import mongoose from 'mongoose';
const { Schema, model } = mongoose;

const commentSchema = new Schema({
  videoId: { type: Schema.Types.ObjectId, ref: 'Video', required: true, index: true },
  authorId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  parentCommentId: { type: Schema.Types.ObjectId, ref: 'Comment', default: null, index: true },
  depth: { type: Number, default: 1, min: 1, max: 2 },
  text: { type: String, required: true, maxlength: 1000, trim: true },
  taggedUserIds: [{ type: Schema.Types.ObjectId, ref: 'User' }],
  likesCount: { type: Number, default: 0, min: 0 },
  deletedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
  moderationReason: { type: String, default: null },
  deletedAt: { type: Date, default: null, index: true }
}, { timestamps: true });

commentSchema.index({ videoId: 1, parentCommentId: 1, createdAt: -1 });

export default model('Comment', commentSchema);