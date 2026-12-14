import { toggleLike } from '../services/likeService.js';

export async function postToggleLike(req, res, next) {
  try {
    const userId = req.user?._id || req.user?.id;
    const { targetType, targetId } = req.body;

    const data = await toggleLike({ userId, targetType, targetId });

    return res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    return next(error);
  }
}