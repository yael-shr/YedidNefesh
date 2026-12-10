import mongoose from 'mongoose';

const { Schema, model } = mongoose;

const notificationSchema = new Schema({
  recipientId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  senderId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  type: {
    type: String,
    enum: ['video_tag', 'comment_tag', 'direct_share', 'system_alert', 'campaign_status'],
    required: true
  },
  videoId: { type: Schema.Types.ObjectId, ref: 'Video', default: null },
  commentId: { type: Schema.Types.ObjectId, ref: 'Comment', default: null },
  message: { type: String, required: true, maxlength: 500 },
  isRead: { type: Boolean, default: false, index: true },
  createdAt: { type: Date, default: Date.now, index: -1 }
}, { timestamps: true });

notificationSchema.index({ recipientId: 1, isRead: 1, createdAt: -1 });

export default model('Notification', notificationSchema);