import { toggleReaction } from '../services/reactionService.js';

export async function postToggleReaction(req, res, next) {
  try {
    const userId = req.user?._id || req.user?.id;
    const { targetType, targetId, type, action } = req.body;
    const reactionType = type ?? action ?? 'like';

    const data = await toggleReaction({
      userId,
      targetType,
      targetId,
      type: reactionType,
    });

    return res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    return next(error);
  }
}

export const postToggleLike = postToggleReaction;