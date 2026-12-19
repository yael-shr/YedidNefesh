import {
  getUserNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
} from '../services/notificationService.js';
import { getIO } from '../socket.js';

export async function listNotifications(req, res, next) {
  try {
    const userId = req.user?._id || req.user?.id;
    const data = await getUserNotifications(userId);
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function readNotification(req, res, next) {
  try {
    const userId = req.user?._id || req.user?.id;
    const notification = await markNotificationAsRead(userId, req.params.id);

    const io = getIO();
    if (io && userId) {
      io.to(`user:${String(userId)}`).emit('notification:read', {
        notificationId: String(req.params.id),
      });
    }

    res.status(200).json({ success: true, data: { notification } });
  } catch (err) {
    next(err);
  }
}

export async function readAllNotifications(req, res, next) {
  try {
    const userId = req.user?._id || req.user?.id;
    const result = await markAllNotificationsAsRead(userId);

    const io = getIO();
    if (io && userId) {
      io.to(`user:${String(userId)}`).emit('notification:read_all');
    }

    res.status(200).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}