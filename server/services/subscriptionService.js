import mongoose from 'mongoose';
import Subscription from '../models/Social/Subscription.js';
import Channel from '../models/Core/Channel.js';

function assertValidObjectId(id, fieldName) {
  if (!id || !mongoose.Types.ObjectId.isValid(id)) {
    const err = new Error(`Invalid ${fieldName}`);
    err.statusCode = 400;
    throw err;
  }
}

export async function toggleSubscription(followerId, channelId) {
  assertValidObjectId(followerId, 'followerId');
  assertValidObjectId(channelId, 'channelId');

  const followerObjectId = new mongoose.Types.ObjectId(followerId);
  const channelObjectId = new mongoose.Types.ObjectId(channelId);

  const channel = await Channel.findById(channelObjectId)
    .select('ownerId isBlocked deletedAt')
    .lean();
  if (!channel) {
    const err = new Error('Channel not found');
    err.statusCode = 404;
    throw err;
  }

  if (channel.ownerId && channel.ownerId.toString() === followerObjectId.toString()) {
    const err = new Error('Cannot subscribe to your own channel');
    err.statusCode = 400;
    throw err;
  }

  const existing = await Subscription.findOne({
    followerId: followerObjectId,
    channelId: channelObjectId,
  });

  let isSubscribed;

  if (existing) {
    const deletion = await Subscription.deleteOne({ _id: existing._id });
    if (deletion.deletedCount > 0) {
      await Channel.updateOne(
        { _id: channelObjectId },
        { $inc: { followersCount: -1 } }
      );
    }
    isSubscribed = false;
  } else {
    if (channel.isBlocked || channel.deletedAt) {
      const err = new Error('Cannot subscribe to a blocked or deleted channel');
      err.statusCode = channel.isBlocked ? 403 : 404;
      throw err;
    }

    try {
      await Subscription.create({
        followerId: followerObjectId,
        channelId: channelObjectId,
      });
      await Channel.updateOne(
        { _id: channelObjectId },
        { $inc: { followersCount: 1 } }
      );
      isSubscribed = true;
    } catch (err) {
      if (err?.code === 11000) {
        isSubscribed = true;
      } else {
        throw err;
      }
    }
  }

  const subscribersCount = await Subscription.countDocuments({
    channelId: channelObjectId,
  });

  return {
    channelId: channelObjectId.toString(),
    isSubscribed,
    subscribersCount,
  };
}

export async function getSubscriptionStatus(followerId, channelId) {
  assertValidObjectId(channelId, 'channelId');

  const channelObjectId = new mongoose.Types.ObjectId(channelId);
  const subscribersCount = await Subscription.countDocuments({
    channelId: channelObjectId,
  });

  if (!followerId) {
    return {
      channelId: channelObjectId.toString(),
      isSubscribed: false,
      subscribersCount,
    };
  }

  assertValidObjectId(followerId, 'followerId');
  const existing = await Subscription.exists({
    followerId: new mongoose.Types.ObjectId(followerId),
    channelId: channelObjectId,
  });

  return {
    channelId: channelObjectId.toString(),
    isSubscribed: Boolean(existing),
    subscribersCount,
  };
}

export async function getUserSubscribedChannelIds(followerId) {
  if (!followerId || !mongoose.Types.ObjectId.isValid(followerId)) {
    return [];
  }

  const subs = await Subscription.find({
    followerId: new mongoose.Types.ObjectId(followerId),
  })
    .select('channelId')
    .lean();

  return subs.map((s) => s.channelId.toString());
}

export async function getSubscribedChannels(followerId) {
  if (!followerId || !mongoose.Types.ObjectId.isValid(followerId)) {
    return [];
  }

  const subscriptions = await Subscription.find({
    followerId: new mongoose.Types.ObjectId(followerId),
  })
    .populate({
      path: 'channelId',
      match: { deletedAt: null, isBlocked: false },
      select: 'name description avatarUrl bannerUrl followersCount ownerId',
      populate: {
        path: 'ownerId',
        select: 'displayName username avatarUrl',
      },
    })
    .sort({ createdAt: -1 })
    .lean();

  return subscriptions
    .filter((subscription) => Boolean(subscription.channelId))
    .map((subscription) => subscription.channelId);
}