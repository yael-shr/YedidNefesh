import mongoose from 'mongoose';

const postSchema = new mongoose.Schema({
  topicId: { type: mongoose.Schema.Types.ObjectId, ref: 'ForumTopic', required: true, index: true },
  authorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  content: { type: String, required: true, maxlength: 2000, trim: true },
  deletedAt: { type: Date, default: null, index: true }
}, { timestamps: true });
export default mongoose.model('ForumPost', postSchema);
