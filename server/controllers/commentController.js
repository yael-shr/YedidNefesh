import * as commentService from '../services/commentService.js';
import { sendSuccess } from '../utils/responseEnvelope.js';
import { getIO } from '../socket.js';

function emitNotifications(notifications = []) {
  const io = getIO();
  if (!io || !Array.isArray(notifications) || notifications.length === 0) return;

  for (const notif of notifications) {
    if (notif?.recipientId) {
      io.to(`user:${String(notif.recipientId)}`).emit('notification:new', {
        notification: notif,
      });
    }
  }
}

export const getVideoComments = async (req, res, next) => {
  try {
    const comments = await commentService.getCommentsByVideoId(req.params.videoId);
    return sendSuccess(res, { comments }, 200);
  } catch (err) {
    next(err);
  }
};

export const addVideoComment = async (req, res, next) => {
  try {
    const authorId = req.user?._id || req.user?.id;
    const { comment, notifications } = await commentService.createComment({
      videoId: req.params.videoId,
      authorId,
      text: req.body.text,
      parentCommentId: req.body.parentCommentId || null,
    });

    const io = getIO();
    if (io) {
      io.to(`video:${String(req.params.videoId)}`).emit('comment:created', {
        videoId: String(req.params.videoId),
        comment,
      });
    }
    emitNotifications(notifications);

    return sendSuccess(res, { comment }, 201);
  } catch (err) {
    next(err);
  }
};

export const editVideoComment = async (req, res, next) => {
  try {
    const userId = req.user?._id || req.user?.id;
    const { comment, notifications } = await commentService.updateComment({
      videoId: req.params.videoId,
      commentId: req.params.commentId,
      userId,
      text: req.body.text,
    });

    const io = getIO();
    if (io) {
      io.to(`video:${String(req.params.videoId)}`).emit('comment:updated', {
        videoId: String(req.params.videoId),
        comment,
      });
    }
    emitNotifications(notifications);

    return sendSuccess(res, { comment }, 200);
  } catch (err) {
    next(err);
  }
};

export const deleteVideoComment = async (req, res, next) => {
  try {
    const userId = req.user?._id || req.user?.id;
    const result = await commentService.deleteComment({
      videoId: req.params.videoId,
      commentId: req.params.commentId,
      userId,
      isAdmin: req.user?.roles?.includes('admin'),
    });

    const io = getIO();
    if (io) {
      io.to(`video:${String(req.params.videoId)}`).emit('comment:deleted', {
        videoId: String(req.params.videoId),
        commentId: String(req.params.commentId),
        deletedId: result.deletedId,
      });
    }

    return sendSuccess(res, result, 200);
  } catch (err) {
    next(err);
  }
};