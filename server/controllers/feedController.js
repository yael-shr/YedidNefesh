import { getFeed } from '../services/feedService.js';

export async function getFeedController(req, res, next) {
  try {
    const userId = req.user?._id || req.user?.id || null;
    const { categoryId = null, page = 1, limit = 30 } = req.query;

    const feedData = await getFeed({
      userId,
      categoryId,
      page,
      limit,
    });

    return res.status(200).json({
      success: true,
      ...feedData,
    });
  } catch (err) {
    next(err);
  }
}