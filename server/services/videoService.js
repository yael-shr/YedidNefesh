import mongoose from 'mongoose';
import { logger } from '../utils/logger.js';
import { createHash } from 'node:crypto';
import Video from '../models/Content/Video.js';
import VideoView from '../models/Content/VideoView.js';
import VideoDailyStat from '../models/Content/VideoDailyStat.js';
import WatchHistory from '../models/Social/WatchHistory.js';
import Channel from '../models/Core/Channel.js';
import User from '../models/Core/User.js';
import Subscription from '../models/Social/Subscription.js';
import { createNotification } from './notificationService.js';
import { AppError } from '../utils/responseEnvelope.js';
import '../models/Core/Category.js';

export {
  getWatchHistory,
  removeFromHistory,
  clearWatchHistory,
  removeMultipleFromHistory,
} from './videoHistoryService.js';

export {
  extractYoutubeVideoId,
  verifyYoutubeOEmbed,
} from './youtubeVideoService.js';

import {
  extractYoutubeVideoId,
  verifyYoutubeOEmbed,
} from './youtubeVideoService.js';

const notifyChannelSubscribers = async ({ channel, video }) => {
  const subscriptions = await Subscription.find({ channelId: channel._id })
    .select('followerId')
    .lean();

  await Promise.all(
    subscriptions.map((subscription) =>
      createNotification({
        recipientId: subscription.followerId,
        senderId: channel.ownerId,
        type: 'new_video',
        videoId: video._id,
        message: `${channel.name} העלה סרטון חדש: ${video.title}`,
      })
    )
  );
};

const buildViewerKey = ({ user, ip, userAgent }) => {
  if (user?._id) {
    return `user:${String(user._id)}`;
  }
  const viewer = `${ip || 'unknown'}|${userAgent || ''}`;
  const hash = createHash('sha256').update(viewer).digest('hex').slice(0, 24);
  return `anon:${hash}`;
};

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const listVideos = async ({ search, categoryId } = {}) => {
  // 1. איתור ערוצים חסומים או מחוקים
  const blockedChannels = await Channel.find({
    $or: [{ isBlocked: true }, { deletedAt: { $ne: null } }],
  })
    .select('_id')
    .lean();

  const blockedChannelIds = blockedChannels.map((c) => c._id);

  // 2. סינון הסרטונים כך שגם סרטוני ערוץ חסום יוסתרו מהפיד
  const filter = {
    status: 'published',
    deletedAt: null,
    channelId: { $nin: blockedChannelIds },
  };

  if (search !== undefined && typeof search !== 'string') {
    throw new AppError('טקסט החיפוש אינו תקין', 400, 'VALIDATION_ERROR');
  }

  const searchText = search?.trim() || '';

  if (searchText.length > 100) {
    throw new AppError('טקסט החיפוש ארוך מדי', 400, 'VALIDATION_ERROR');
  }

  if (searchText) {
    const searchRegex = new RegExp(escapeRegex(searchText), 'i');
    filter.$or = ['title', 'description', 'tags'].map((field) => ({
      [field]: searchRegex,
    }));
  }

  if (categoryId) {
    if (!mongoose.Types.ObjectId.isValid(categoryId)) {
      throw new AppError('מזהה קטגוריה לא תקין', 400, 'VALIDATION_ERROR');
    }
    filter.categoryId = categoryId;
  }

  return Video.find(filter)
    .sort({ createdAt: -1 })
    .populate({ path: 'channelId', select: 'name avatarUrl' })
    .populate({ path: 'categoryId', select: 'name slug' })
    .lean();
};

export const recordVideoView = async (
  videoId,
  { user, ip, userAgent, stoppedAtSec } = {}
) => {
  if (!mongoose.Types.ObjectId.isValid(videoId)) {
    throw new AppError('מזהה סרטון לא תקין', 400, 'VALIDATION_ERROR');
  }

  const video = await Video.findOne({ _id: videoId, deletedAt: null }).select(
    '_id viewsCount channelId'
  );

  if (!video) {
    throw new AppError('הסרטון המבוקש לא נמצא', 404, 'NOT_FOUND');
  }

  let counted = false;

  try {
    await VideoView.create({
      videoId: video._id,
      viewerKey: buildViewerKey({ user, ip, userAgent }),
    });
    counted = true;
  } catch (err) {
    if (err?.code !== 11000) {
      throw err;
    }
  }

  let viewsCount = video.viewsCount;

  if (counted) {
    const updatedVideo = await Video.findByIdAndUpdate(
      video._id,
      { $inc: { viewsCount: 1 } },
      { new: true }
    );

    if (updatedVideo) {
      viewsCount = updatedVideo.viewsCount;
    }

    const dayKey = new Date().toISOString().slice(0, 10);
    await VideoDailyStat.findOneAndUpdate(
      { date: dayKey, videoId: video._id },
      {
        $inc: { views: 1 },
        $setOnInsert: { channelId: video.channelId ?? null },
      },
      { upsert: true }
    );
  }

  if (user?._id) {
    const update = { $set: { watchedAt: new Date() } };

    if (
      typeof stoppedAtSec === 'number' &&
      Number.isFinite(stoppedAtSec) &&
      stoppedAtSec >= 0
    ) {
      update.$set.stoppedAtSec = Math.floor(stoppedAtSec);
    }

    const historyFilter = { userId: user._id, videoId: video._id };

    try {
      await WatchHistory.findOneAndUpdate(historyFilter, update, {
        upsert: true,
        new: true,
        setDefaultsOnInsert: true,
      });
    } catch (err) {
      if (err?.code !== 11000) {
        throw err;
      }
      await WatchHistory.findOneAndUpdate(historyFilter, update, { new: true });
    }
  }

  return {
    videoId: String(video._id),
    counted,
    viewsCount,
  };
};

/**
 * שליפת סרטון בודד לפי מזהה (כולל פרטי ערוץ וקטגוריה)
 */
export const getVideoById = async (videoId) => {
  if (!mongoose.Types.ObjectId.isValid(videoId)) {
    return null;
  }

  const video = await Video.findOne({
    _id: videoId,
    deletedAt: null,
    status: 'published',
  })
    .populate('channelId')
    .populate('categoryId');

  if (!video || !video.channelId || video.channelId.isBlocked) {
    return null;
  }

  return video;
};

/**
 * פרסום סרטון YouTube חדש לערוץ (כולל זיהוי אוטומטי של סרטוני Shorts)
 */
export const createVideo = async (user, videoData) => {
  const { title, description, categoryId, tags, youtubeUrl, status, contentType } = videoData;

  const isAdmin = Array.isArray(user.roles)
    ? user.roles.includes('admin')
    : user.role === 'admin';

  if (!user.hasChannel && !isAdmin) {
    throw new AppError('רק בעל ערוץ או מנהל מערכת רשאים לפרסם סרטונים', 403, 'FORBIDDEN');
  }

  // איתור הערוץ של המשתמש המחובר
  const channel = await Channel.findOne({
    ownerId: user._id,
    deletedAt: null,
  });

  if (!channel) {
    throw new AppError('לא נמצא ערוץ פעיל המשויך למשתמש זה', 403, 'FORBIDDEN');
  }

  if (channel.isBlocked) {
    throw new AppError('הערוץ שלך חסום ואינו יכול לפרסם תכנים חדשים', 403, 'FORBIDDEN');
  }

  const youtubeVideoId = extractYoutubeVideoId(youtubeUrl);

  if (!youtubeVideoId) {
    throw new AppError('קישור YouTube אינו תקין', 400, 'VALIDATION_ERROR');
  }

  // אימות מול YouTube oEmbed API
  await verifyYoutubeOEmbed(youtubeVideoId);

  const thumbnailUrl = `https://img.youtube.com/vi/${youtubeVideoId}/hqdefault.jpg`;

  const cleanTags = Array.isArray(tags)
    ? tags.map((t) => String(t).trim()).filter(Boolean)
    : [];

  // זיהוי אם הקישור שייך ל-Shorts
  const isShortLink = /shorts/i.test(youtubeUrl);
  const finalContentType = isShortLink || contentType === 'short' ? 'short' : 'lecture';
  const defaultDuration = finalContentType === 'short' ? 59 : 0;

  try {
    const newVideo = await Video.create({
      channelId: channel._id,
      title: title?.trim(),
      description: description?.trim() || '',
      categoryId,
      tags: cleanTags,
      youtubeUrl: youtubeUrl.trim(),
      youtubeVideoId,
      thumbnailUrl,
      contentType: finalContentType,
      durationSec: defaultDuration,
      isEmbeddable: true,
      lastEmbedCheckAt: new Date(),
      status: status === 'draft' ? 'draft' : 'published',
    });

    if (newVideo.status === 'published') {
      await notifyChannelSubscribers({ channel, video: newVideo });
    }

    return newVideo;
  } catch (err) {
    if (err.code === 11000) {
      throw new AppError('סרטון YouTube זה כבר קיים במערכת', 409, 'CONFLICT');
    }
    throw err;
  }
};

/**
 * עדכון פרטי סרטון קיים
 */
export const updateVideo = async (videoId, updateData) => {
  if (!mongoose.Types.ObjectId.isValid(videoId)) {
    throw new AppError('מזהה סרטון לא תקין', 400, 'VALIDATION_ERROR');
  }

  const existingVideo = await Video.findOne({
    _id: videoId,
    deletedAt: null,
  }).select('_id title status channelId');

  const allowedFields = {};

  if (updateData.title !== undefined) allowedFields.title = updateData.title.trim();
  if (updateData.description !== undefined) allowedFields.description = updateData.description.trim();
  if (updateData.categoryId !== undefined) allowedFields.categoryId = updateData.categoryId;

  if (Array.isArray(updateData.tags)) {
    allowedFields.tags = updateData.tags.map((t) => String(t).trim()).filter(Boolean);
  }

  if (['draft', 'published', 'hidden', 'blocked_embed'].includes(updateData.status)) {
    allowedFields.status = updateData.status;
    allowedFields.isEmbeddable = updateData.status !== 'blocked_embed';
    allowedFields.lastEmbedCheckAt = new Date();
  }

  const updatedVideo = await Video.findOneAndUpdate(
    { _id: videoId, deletedAt: null },
    { $set: allowedFields },
    { new: true, runValidators: true }
  );

  if (!updatedVideo) {
    throw new AppError('הסרטון המבוקש לא נמצא', 404, 'NOT_FOUND');
  }

  if (
    existingVideo &&
    existingVideo.status !== 'published' &&
    updatedVideo.status === 'published'
  ) {
    const channel = await Channel.findById(updatedVideo.channelId).select('_id name ownerId');
    if (channel) {
      await notifyChannelSubscribers({ channel, video: updatedVideo });
    }
  }

  return updatedVideo;
};

/**
 * מחיקה רכה של סרטון
 */
export const deleteVideo = async (videoId) => {
  if (!mongoose.Types.ObjectId.isValid(videoId)) {
    throw new AppError('מזהה סרטון לא תקין', 400, 'VALIDATION_ERROR');
  }

  const deletedVideo = await Video.findOneAndUpdate(
    { _id: videoId, deletedAt: null },
    { $set: { deletedAt: new Date() } },
    { new: true }
  );

  if (!deletedVideo) {
    throw new AppError('הסרטון המבוקש לא נמצא', 404, 'NOT_FOUND');
  }

  const channel = await Channel.findById(deletedVideo.channelId).select('ownerId');
  if (channel) {
    await User.findByIdAndUpdate(channel.ownerId, {
      $set: { lastVideoDeletedAt: new Date() },
    });
  }

  return deletedVideo;
};

export const recheckVideoEmbedStatus = async (videoId) => {
  if (!mongoose.Types.ObjectId.isValid(videoId)) {
    throw new AppError('מזהה סרטון לא תקין', 400, 'VALIDATION_ERROR');
  }

  const video = await Video.findOne({ _id: videoId, deletedAt: null });

  if (!video) {
    throw new AppError('הסרטון המבוקש לא נמצא', 404, 'NOT_FOUND');
  }

  try {
    await verifyYoutubeOEmbed(video.youtubeVideoId);
    const nextStatus = video.status === 'blocked_embed' ? 'published' : video.status;
    const now = new Date();

    video.isEmbeddable = true;
    video.lastEmbedCheckAt = now;
    video.status = nextStatus;

    await Video.findByIdAndUpdate(video._id, {
      $set: {
        isEmbeddable: true,
        lastEmbedCheckAt: now,
        status: nextStatus,
      },
    });

    return { video, embeddable: true };
  } catch (err) {
    if (err?.code === 'UNEMBEDDABLE_VIDEO') {
      const now = new Date();
      video.isEmbeddable = false;
      video.status = 'blocked_embed';
      video.lastEmbedCheckAt = now;

      await Video.findByIdAndUpdate(video._id, {
        $set: {
          isEmbeddable: false,
          status: 'blocked_embed',
          lastEmbedCheckAt: now,
        },
      });

      return { video, embeddable: false };
    }
    throw err;
  }
};

const EMBED_CHECK_INTERVAL_MS = 24 * 60 * 60 * 1000; // 24 שעות

export const recheckStaleVideos = async (batchSize = 20) => {
  const staleBefore = new Date(Date.now() - EMBED_CHECK_INTERVAL_MS);

  const videosToCheck = await Video.find({
    status: 'published',
    deletedAt: null,
    $or: [
      { lastEmbedCheckAt: { $lt: staleBefore } },
      { lastEmbedCheckAt: null },
    ],
  })
    .select('_id')
    .limit(batchSize)
    .lean();

  let blockedCount = 0;

  for (const v of videosToCheck) {
    try {
      const result = await recheckVideoEmbedStatus(v._id);
      if (!result.embeddable) blockedCount += 1;
    } catch (err) {
      logger.error(`שגיאה בבדיקת הטמעה לסרטון ${v._id}`, {
        message: err?.message || String(err),
      });
    }
  }

  return { checked: videosToCheck.length, blocked: blockedCount };
};

/**
 * שליפת סרטונים מומלצים/קשורים סביב סרטון נוכחי
 */
export const getRelatedVideos = async (videoId, limit = 10) => {
  if (!mongoose.Types.ObjectId.isValid(videoId)) {
    throw new AppError('מזהה סרטון לא תקין', 400, 'VALIDATION_ERROR');
  }

  const currentVideo = await Video.findOne({ _id: videoId, deletedAt: null });
  if (!currentVideo) {
    throw new AppError('הסרטון המבוקש לא נמצא', 404, 'NOT_FOUND');
  }

  const blockedChannels = await Channel.find({
    $or: [{ isBlocked: true }, { deletedAt: { $ne: null } }],
  })
    .select('_id')
    .lean();

  const blockedChannelIds = blockedChannels.map((c) => c._id);

  const filter = {
    _id: { $ne: currentVideo._id },
    status: 'published',
    deletedAt: null,
    channelId: { $nin: blockedChannelIds },
    $or: [
      { categoryId: currentVideo.categoryId },
      { channelId: currentVideo.channelId },
    ],
  };

  const limitNum = Math.min(Math.max(parseInt(limit, 10) || 10, 1), 20);

  const relatedVideos = await Video.find(filter)
    .populate({ path: 'channelId', select: 'name avatarUrl' })
    .populate({ path: 'categoryId', select: 'name slug' })
    .lean();

  const shuffled = relatedVideos.sort(() => 0.5 - Math.random());

  if (shuffled.length < limitNum) {
    const existingIds = [currentVideo._id, ...shuffled.map((v) => v._id)];
    const fallbackVideos = await Video.find({
      _id: { $nin: existingIds },
      status: 'published',
      deletedAt: null,
      channelId: { $nin: blockedChannelIds },
    })
      .sort({ createdAt: -1 })
      .limit(limitNum - shuffled.length)
      .populate({ path: 'channelId', select: 'name avatarUrl' })
      .populate({ path: 'categoryId', select: 'name slug' })
      .lean();

    return [...shuffled, ...fallbackVideos];
  }

  return shuffled.slice(0, limitNum);
};
/**
 * שליפת פיד סרטוני Shorts בלבד (ללא סרטוני הרצאות ארוכים וללא Fallback)
 */
export const getShortsVideos = async ({ limit = 20 } = {}) => {
  // 1. איתור ערוצים חסומים או מחוקים
  const blockedChannels = await Channel.find({
    $or: [{ isBlocked: true }, { deletedAt: { $ne: null } }],
  })
    .select('_id')
    .lean();

  const blockedChannelIds = blockedChannels.map((c) => c._id);
  const limitNum = Math.min(Math.max(parseInt(limit, 10) || 20, 1), 50);

  // 2. סינון קפדני ובלעדי: אך ורק סרטוני שורטס!
  const filter = {
    status: 'published',
    deletedAt: null,
    channelId: { $nin: blockedChannelIds },
    $or: [
      { contentType: 'short' },
      { youtubeUrl: { $regex: /shorts/i } },
      { durationSec: { $gt: 0, $lte: 60 } },
    ],
  };

  // 3. שליפת השורטס בלבד (ללא שום Fallback לסרטונים כלליים)
  const shortsVideos = await Video.find(filter)
    .sort({ createdAt: -1 })
    .limit(limitNum)
    .populate({ path: 'channelId', select: 'name avatarUrl' })
    .populate({ path: 'categoryId', select: 'name slug' })
    .lean();

  // החזרת השורטס מעורבבים אקראית
  return shortsVideos.sort(() => 0.5 - Math.random());
};