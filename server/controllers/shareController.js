import { searchUsersForShare, shareVideoWithUser } from '../services/shareService.js';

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
    res.status(201).json({ success: true, data: { notification } });
  } catch (err) {
    next(err);
  }
}