import mongoose from 'mongoose';
import Channel from '../models/Core/Channel.js';
import Video from '../models/Content/Video.js';
import Reaction from '../models/Social/Reaction.js';
import Subscription from '../models/Social/Subscription.js';
import { AppError } from '../utils/responseEnvelope.js';
import '../models/Core/Category.js';
import AuditLog from '../models/Advertising/AuditLog.js';

export const createChannel = async (ownerId, { name, description, avatarUrl, bannerUrl }) => {
  if (!name || name.trim().length < 3) {
    throw new AppError('שם הערוץ חייב להכיל לפחות 3 תווים', 400, 'VALIDATION_ERROR');
  }

  const existingUserChannel = await Channel.findOne({ ownerId, deletedAt: null }).lean();
  if (existingUserChannel) {
    throw new AppError('למשתמש זה כבר קיים ערוץ פעיל במערכת', 409, 'CONFLICT');
  }

  const channel = await Channel.create({
    ownerId,
    name: name.trim(),
    description: description?.trim() || '',
    avatarUrl: avatarUrl?.trim() || '',
    bannerUrl: bannerUrl?.trim() || '',
  });

  return channel;
};

export const getChannelById = async (channelId, currentUserId = null) => {
  if (!mongoose.Types.ObjectId.isValid(channelId)) {
    throw new AppError('מזהה ערוץ אינו תקין', 400, 'VALIDATION_ERROR');
  }

  const channel = await Channel.findOne({
    _id: channelId,
    deletedAt: null,
    isBlocked: false,
  })
    .populate('ownerId', 'username displayName avatarUrl')
    .lean();

  if (!channel) {
    throw new AppError('הערוץ המבוקש לא נמצא', 404, 'NOT_FOUND');
  }

  const effectiveUserId = currentUserId;

  const [subscribersCount, existingSubscription, videos] = await Promise.all([
    Subscription.countDocuments({ channelId: channel._id }),
    effectiveUserId
      ? Subscription.exists({
          followerId: effectiveUserId,
          channelId: channel._id,
        })
      : Promise.resolve(null),
    Video.find({
      channelId: channel._id,
      status: 'published',
      deletedAt: null,
    })
      .populate('categoryId', 'name slug')
      .sort({ createdAt: -1 })
      .lean(),
  ]);

  const ownerIdString = channel.ownerId?._id
    ? String(channel.ownerId._id)
    : channel.ownerId
      ? String(channel.ownerId)
      : null;

  const isOwner = Boolean(
    effectiveUserId && ownerIdString && String(effectiveUserId) === ownerIdString
  );

  const enrichedChannel = {
    ...channel,
    followersCount: subscribersCount,
    isSubscribed: Boolean(existingSubscription),
    isOwner,
  };

  const videoIds = videos.map((v) => v._id);
  let reactionMap = new Map();
  let dislikeCountMap = new Map();

  if (videoIds.length > 0) {
    const queries = [];

    if (effectiveUserId) {
      queries.push(
        Reaction.find({
          userId: effectiveUserId,
          targetType: 'video',
          targetId: { $in: videoIds },
        })
          .select('targetId type')
          .lean()
          .then((reactions) => {
            reactionMap = new Map(reactions.map((r) => [String(r.targetId), r.type]));
          })
      );
    }

    if (isOwner) {
      queries.push(
        Reaction.aggregate([
          {
            $match: {
              targetType: 'video',
              targetId: { $in: videoIds },
              type: 'dislike',
            },
          },
          {
            $group: {
              _id: '$targetId',
              count: { $sum: 1 },
            },
          },
        ]).then((counts) => {
          dislikeCountMap = new Map(counts.map((c) => [String(c._id), c.count]));
        })
      );
    }

    await Promise.all(queries);
  }

  const enrichedVideos = videos.map((video) => {
    const reactionType = reactionMap.get(String(video._id)) || null;
    return {
      ...video,
      isLiked: reactionType === 'like',
      isDisliked: reactionType === 'dislike',
      ...(isOwner ? { dislikesCount: dislikeCountMap.get(String(video._id)) || 0 } : {}),
    };
  });

  return { channel: enrichedChannel, videos: enrichedVideos };
};

export const updateChannel = async (channelId, updateData) => {
  if (!mongoose.Types.ObjectId.isValid(channelId)) {
    throw new AppError('מזהה ערוץ אינו תקין', 400, 'VALIDATION_ERROR');
  }

  // סינון שדות מותרים בלבד (מניעת שינוי ownerId או followersCount)
  const allowedFields = {};
  if (updateData.name !== undefined) allowedFields.name = updateData.name.trim();
  if (updateData.description !== undefined) allowedFields.description = updateData.description.trim();
  if (updateData.avatarUrl !== undefined) allowedFields.avatarUrl = updateData.avatarUrl.trim();
  if (updateData.bannerUrl !== undefined) allowedFields.bannerUrl = updateData.bannerUrl.trim();

  try {
    const updatedChannel = await Channel.findOneAndUpdate(
      { _id: channelId, deletedAt: null },
      { $set: allowedFields },
      { new: true, runValidators: true }
    ).populate('ownerId', 'displayName username avatarUrl');

    if (!updatedChannel) {
      throw new AppError('הערוץ המבוקש לא נמצא', 404, 'NOT_FOUND');
    }

    return updatedChannel;
  } catch (err) {
    if (err.code === 11000) {
      throw new AppError('שם ערוץ זה כבר תפוס, בחרי שם אחר', 409, 'CONFLICT');
    }
    throw err;
  }
};

export const toggleChannelBlock = async (channelId, { isBlocked, blockedReason }, adminId) => {
  if (!mongoose.Types.ObjectId.isValid(channelId)) {
    throw new AppError('מזהה ערוץ לא תקין', 400, 'VALIDATION_ERROR');
  }

  const channel = await Channel.findOne({ _id: channelId, deletedAt: null });
  if (!channel) {
    throw new AppError('הערוץ המבוקש לא נמצא', 404, 'NOT_FOUND');
  }

  await AuditLog.create({
  actorId: adminId,
  action: isBlocked ? 'CHANNEL_BLOCKED' : 'CHANNEL_UNBLOCKED',
  targetType: 'Channel',
  targetId: channel._id,
  details: {
    isBlocked,
    reason: channel.blockedReason || null,
  },
});

  channel.isBlocked = Boolean(isBlocked);
  channel.blockedReason = channel.isBlocked
    ? blockedReason?.trim() || 'הפרת כללי הקהילה'
    : null;

  await channel.save();
  return channel;
};