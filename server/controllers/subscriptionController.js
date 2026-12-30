import {
  toggleSubscription,
  getSubscriptionStatus,
  getSubscribedChannels,
} from '../services/subscriptionService.js';

export async function toggleChannelSubscription(req, res, next) {
  try {
    const followerId = req.user?._id || req.user?.id;
    const channelId = req.body?.channelId || req.params?.channelId;

    if (!channelId) {
      const err = new Error('channelId is required');
      err.statusCode = 400;
      return next(err);
    }

    const data = await toggleSubscription(followerId, channelId);

    return res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    return next(error);
  }
}

export async function fetchSubscriptionStatus(req, res, next) {
  try {
    const followerId = req.user?._id || req.user?.id || null;
    const channelId = req.params?.channelId || req.query?.channelId;

    if (!channelId) {
      const err = new Error('channelId is required');
      err.statusCode = 400;
      return next(err);
    }

    const data = await getSubscriptionStatus(followerId, channelId);

    return res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    return next(error);
  }
}

export async function fetchSubscribedChannels(req, res, next) {
  try {
    const followerId = req.user?._id || req.user?.id;
    const channels = await getSubscribedChannels(followerId);
    return res.status(200).json({
      success: true,
      data: { channels },
    });
  } catch (error) {
    return next(error);
  }
}