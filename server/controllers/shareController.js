import { searchUsersForShare, shareVideoWithUser } from '../services/shareService.js';
import { getIO } from '../socket.js';

export async function getShareRecipients(req, res, next) {
  try {
    const currentUserId = req.user?._id || req.user?.id;
    const q = req.query?.q || '';
    const users = await searchUsersForShare(q, currentUserId);
    res.status(200).json({ success: true, data: { users } });
  } catch (err) {
    next(err);
  }
}

export async function sendDirectVideoShare(req, res, next) {
  try {
    const senderId = req.user?._id || req.user?.id;
    const { recipientId, videoId } = req.body;
    const notification = await shareVideoWithUser({
      senderId,
      recipientId,
      videoId,
    });

    const io = getIO();
    const targetRecipientId = notification?.recipientId || recipientId;
    if (io && targetRecipientId) {
      io.to(`user:${String(targetRecipientId)}`).emit('notification:new', {
        notification,
      });
    }

    res.status(201).json({ success: true, data: { notification } });
  } catch (err) {
    next(err);
  }
}