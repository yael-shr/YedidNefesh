import mongoose from 'mongoose';

const { Schema, model } = mongoose;

const forumPostSchema = new Schema({
  topicId: { type: Schema.Types.ObjectId, ref: 'ForumTopic', required: true, index: true },
  authorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  content: { type: String, required: true, maxlength: 2000, trim: true },
  deletedAt: { type: Date, default: null, index: true }
}, { timestamps: true });

export default model('ForumPost', forumPostSchema);