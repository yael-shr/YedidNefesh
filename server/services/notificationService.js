import mongoose from 'mongoose';
import Notification from '../models/Social/Notification.js';
import { getIO } from '../socket.js';
import { AppError } from '../utils/responseEnvelope.js';

export async function createNotification({
  recipientId,
  senderId,
  type,
  videoId = null,
  commentId = null,
  message,
}) {
  if (!recipientId || !senderId || !type || !message) {
    throw new AppError('חסרים שדות חובה ליצירת התראה', 400, 'INVALID_NOTIFICATION');
  }

  const created = await Notification.create({
    recipientId,
    senderId,
    type,
    videoId,
    commentId,
    message,
  });

  const populated = await Notification.findById(created._id)
    .populate('senderId', 'username displayName avatarUrl')
    .populate('videoId', 'title')
    .lean();

  const notification = populated || created.toObject();

  const io = getIO();
  if (io) {
    io.to(`user:${String(recipientId)}`).emit('notification:new', {
      notification,
    });
  }

  return notification;
}

export async function getUserNotifications(userId) {
  const notifications = await Notification.find({ recipientId: userId })
    .populate('senderId', 'username displayName avatarUrl')
    .populate('videoId', 'title')
    .sort({ createdAt: -1 })
    .limit(30)
    .lean();

  const unreadCount = await Notification.countDocuments({
    recipientId: userId,
    isRead: false,
  });

  return { notifications, unreadCount };
}

export async function markNotificationAsRead(userId, notificationId) {
  if (!mongoose.Types.ObjectId.isValid(notificationId)) {
    throw new AppError('מזהה התראה לא תקין', 400, 'INVALID_ID');
  }

  const notification = await Notification.findOneAndUpdate(
    { _id: notificationId, recipientId: userId },
    { $set: { isRead: true } },
    { new: true }
  ).lean();

  if (!notification) {
    throw new AppError('ההתראה לא נמצאה', 404, 'NOT_FOUND');
  }

  return notification;
}

export async function markAllNotificationsAsRead(userId) {
  await Notification.updateMany(
    { recipientId: userId, isRead: false },
    { $set: { isRead: true } }
  );

  return { success: true };
}