import mongoose from 'mongoose';

const { Schema, model } = mongoose;

const forumTopicSchema = new Schema({
  videoId: { type: Schema.Types.ObjectId, ref: 'Video', required: true, index: true },
  authorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true, minlength: 3, maxlength: 150, trim: true },
  description: { type: String, maxlength: 1000, default: '' },
  opensAt: { type: Date, required: true }, // שעת פתיחת הדיון
  closesAt: { type: Date, required: true }, // שעת סגירת הדיון
  status: { type: String, enum: ['scheduled', 'active', 'closed'], default: 'scheduled', index: true },
  deletedAt: { type: Date, default: null, index: true }
}, { timestamps: true });

export default model('ForumTopic', forumTopicSchema);