const reportSchema = new mongoose.Schema({
  reporterId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  targetType: { type: String, enum: ['video', 'comment', 'channel', 'forum_topic'], required: true },
  targetId: { type: mongoose.Schema.Types.ObjectId, required: true },
  reason: { type: String, enum: ['copyright_claim', 'spam', 'general_issue', 'inappropriate_content'], required: true },
  details: { type: String, default: '' },
  status: { type: String, enum: ['pending', 'reviewed', 'actioned', 'dismissed'], default: 'pending', index: true },
  handledBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null }
}, { timestamps: true });
export const Report = mongoose.model('Report', reportSchema);
