// ForumTopic.js
import mongoose from 'mongoose';
const topicSchema = new mongoose.Schema({
  videoId: { type: mongoose.Schema.Types.ObjectId, ref: 'Video', required: true, index: true },
  authorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true, minlength: 3, maxlength: 150, trim: true },
  description: { type: String, maxlength: 1000, default: '' },
  opensAt: { type: Date, required: true },
  closesAt: { type: Date, required: true },
  status: { type: String, enum: ['scheduled', 'active', 'closed'], default: 'scheduled', index: true },
  deletedAt: { type: Date, default: null, index: true }
}, { timestamps: true });
export default mongoose.model('ForumTopic', topicSchema);