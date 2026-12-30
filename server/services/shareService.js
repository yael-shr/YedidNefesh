import mongoose from 'mongoose';
import Notification from '../models/Social/Notification.js';
import User from '../models/Core/User.js';
import Video from '../models/Content/Video.js';
import { AppError } from '../utils/responseEnvelope.js';

export async function searchUsersForShare(query = '', currentUserId) {
  const trimmed = typeof query === 'string' ? query.trim() : '';
  const filter = {
    _id: { $ne: currentUserId },
    deletedAt: null,
    isAccountBlocked: { $ne: true },
  };

  if (trimmed) {
    const escaped = trimmed.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    filter.$or = [{ username: regex }, { displayName: regex }];
  }

  const users = await User.find(filter)
    .select('_id username displayName avatarUrl')
    .limit(20)
    .lean();

  return users;
}

export async function shareVideoWithUser({ senderId, recipientId, videoId }) {
  if (!mongoose.Types.ObjectId.isValid(videoId)) {
    throw new AppError('מזהה סרטון לא תקין', 400, 'INVALID_ID');
  }
  if (!mongoose.Types.ObjectId.isValid(recipientId)) {
    throw new AppError('מזהה משתמש יעד לא תקין', 400, 'INVALID_ID');
  }
  if (String(senderId) === String(recipientId)) {
    throw new AppError('לא ניתן לשתף סרטון עם עצמך', 400, 'VALIDATION_ERROR');
  }

  const [video, recipient, sender] = await Promise.all([
    Video.findOne({ _id: videoId, deletedAt: null }).select('_id title').lean(),
    User.findOne({
      _id: recipientId,
      deletedAt: null,
      isAccountBlocked: { $ne: true },
    })
      .select('_id username displayName')
      .lean(),
    User.findById(senderId).select('_id username displayName').lean(),
  ]);

  if (!video) {
    throw new AppError('הסרטון לא נמצא', 404, 'NOT_FOUND');
  }
  if (!recipient) {
    throw new AppError('המשתמש הנבחר לא נמצא', 404, 'NOT_FOUND');
  }

  const senderName = sender?.displayName || sender?.username || 'משתמש';
  const videoTitle = video?.title ? ` "${video.title}"` : '';
  const message = `${senderName} שיתף/ה איתך סרטון${videoTitle}`.slice(0, 500);

  const notification = await Notification.create({
    recipientId: recipient._id,
    senderId,
    type: 'direct_share',
    videoId: video._id,
    commentId: null,
    message,
    isRead: false,
  });

  return notification;
}