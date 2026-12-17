import { toggleReaction } from '../services/reactionService.js';
import { getIO } from '../socket.js';

export async function postToggleReaction(req, res, next) {
  try {
    const userId = req.user?._id || req.user?.id;
    const { targetType, targetId, type, action, videoId } = req.body;
    const reactionType = type ?? action ?? 'like';

    const data = await toggleReaction({
      userId,
      targetType,
      targetId,
      type: reactionType,
    });

    const io = getIO();
    const resolvedVideoId =
      videoId || (targetType === 'video' ? targetId : null);

    if (io && resolvedVideoId) {
      io.to(`video:${String(resolvedVideoId)}`).emit('reaction:updated', {
        videoId: String(resolvedVideoId),
        targetType,
        targetId: String(targetId),
        likesCount: data.likesCount,
      });
    }

    return res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    return next(error);
  }
}

export const postToggleLike = postToggleReaction;