import mongoose from 'mongoose';
const notificationSchema = new mongoose.Schema({
  recipientId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  senderId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  type: { type: String, enum: ['video_tag', 'comment_tag', 'direct_share', 'system_alert', 'campaign_status', 'new_video'], required: true },
  videoId: { type: mongoose.Schema.Types.ObjectId, ref: 'Video', default: null },
  commentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Comment', default: null },
  message: { type: String, required: true, maxlength: 500 },
  isRead: { type: Boolean, default: false, index: true }
}, { timestamps: true });
notificationSchema.index({ recipientId: 1, isRead: 1, createdAt: -1 });
export default mongoose.model('Notification', notificationSchema);