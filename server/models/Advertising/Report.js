import mongoose from 'mongoose';

const { Schema, model } = mongoose;

const reportSchema = new Schema({
  reporterId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  targetType: { type: String, enum: ['video', 'comment', 'channel', 'forum_topic'], required: true },
  targetId: { type: Schema.Types.ObjectId, required: true },
  reason: { type: String, enum: ['copyright_claim', 'spam', 'general_issue', 'inappropriate_content'], required: true },
  details: { type: String, default: '' },
  status: { type: String, enum: ['pending', 'reviewed', 'actioned', 'dismissed'], default: 'pending', index: true },
  handledBy: { type: Schema.Types.ObjectId, ref: 'User', default: null }
}, { timestamps: true });

export default model('Report', reportSchema);