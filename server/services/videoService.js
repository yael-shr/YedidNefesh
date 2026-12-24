import mongoose from 'mongoose';
import { createHash } from 'node:crypto';
import Video from '../models/Content/Video.js';
import VideoView from '../models/Content/VideoView.js';
import VideoDailyStat from '../models/Content/VideoDailyStat.js';
import WatchHistory from '../models/Social/WatchHistory.js';
import Channel from '../models/Core/Channel.js';
import User from '../models/Core/User.js';
import { AppError } from '../utils/responseEnvelope.js';
import '../models/Core/Category.js';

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

export const getWatchHistory = async (userId) => {
  const entries = await WatchHistory.find({ userId })
    .sort({ watchedAt: -1 })
    .populate({
      path: 'videoId',
      match: { deletedAt: null },
      populate: [
        { path: 'channelId', select: 'name' },
        { path: 'categoryId', select: 'name' },
      ],
    })
    .lean();

  return entries
    .filter((entry) => Boolean(entry.videoId))
    .map((entry) => ({
      _id: entry._id,
      watchedAt: entry.watchedAt,
      stoppedAtSec: entry.stoppedAtSec,
      video: entry.videoId,
    }));
};

export const removeFromHistory = async (userId, videoId) => {
  if (!mongoose.Types.ObjectId.isValid(videoId)) {
    throw new AppError('מזהה סרטון לא תקין', 400, 'VALIDATION_ERROR');
  }

  const deletedRecord = await WatchHistory.findOneAndDelete({ userId, videoId });
  if (!deletedRecord) {
    throw new AppError('הרשומה לא נמצאה בהיסטוריית הצפייה', 404, 'NOT_FOUND');
  }

  return { message: 'הסרטון הוסר מההיסטוריה בהצלחה' };
};

export const clearWatchHistory = async (userId) => {
  const result = await WatchHistory.deleteMany({ userId });
  return {
    message: 'היסטוריית הצפייה נוקתה בהצלחה',
    deletedCount: result.deletedCount,
  };
};

export const removeMultipleFromHistory = async (userId, videoIds) => {
  if (!Array.isArray(videoIds) || videoIds.length === 0) {
    throw new AppError('יש לספק רשימת מזהי סרטונים למחיקה', 400, 'VALIDATION_ERROR');
  }

  const validIds = videoIds.filter((id) => mongoose.Types.ObjectId.isValid(id));
  if (validIds.length === 0) {
    throw new AppError('לא סופקו מזהי סרטונים תקינים', 400, 'VALIDATION_ERROR');
  }

  const result = await WatchHistory.deleteMany({
    userId,
    videoId: { $in: validIds },
  });

  return {
    message: 'הסרטונים הנבחרים הוסרו מההיסטוריה בהצלחה',
    deletedCount: result.deletedCount,
  };
};

/**
 * חילוץ מזהה סרטון YouTube (11 תווים) מפורמטים שונים של קישורים
 */
export const extractYoutubeVideoId = (url) => {
  if (!url || typeof url !== 'string') return null;
  const regex =
    /(?:youtube\.com\/(?:watch\?v=|embed\/|v\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/;
  const match = url.trim().match(regex);
  return match ? match[1] : null;
};

/**
 * אימות זמינות להטמעה מול YouTube oEmbed API הציבורי
 */
export const verifyYoutubeOEmbed = async (youtubeVideoId) => {
  const oembedUrl = `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${youtubeVideoId}&format=json`;

  try {
    const response = await fetch(oembedUrl, {
      signal: AbortSignal.timeout(5000),
    });

    if (!response.ok) {
      throw new AppError(
        'הסרטון פרטי, לא קיים או חסום להטמעה ביוטיוב',
        400,
        'UNEMBEDDABLE_VIDEO'
      );
    }

    const data = await response.json();
    if (!data || !data.html) {
      throw new AppError(
        'לא ניתן להטמיע סרטון זה בנגן האתר',
        400,
        'UNEMBEDDABLE_VIDEO'
      );
    }

    return data;
  } catch (err) {
    if (err instanceof AppError) throw err;

    const causeCode = err?.cause?.code || err?.code || '';
    const isLocalSslFilterError =
      causeCode.includes('CERT') ||
      causeCode === 'UNABLE_TO_VERIFY_LEAF_SIGNATURE' ||
      causeCode === 'ERR_TLS_CERT_ALTNAME_INVALID';

    // בסביבת פיתוח מקומית עם סינון אינטרנט (נטפרי/אתרוג), מאפשרים המשך לאחר רישום אזהרה
    if (isLocalSslFilterError && process.env.NODE_ENV !== 'production') {
      console.warn('⚠️ דילוג על אימות תעודת SSL מקומית מול YouTube oEmbed:', causeCode);
      return { html: '<iframe></iframe>' };
    }

    console.error('❌ שגיאת תקשורת מול YouTube oEmbed:', err?.cause || err);
    throw new AppError(
      'הסרטון פרטי, לא קיים או חסום להטמעה ביוטיוב',
      400,
      'UNEMBEDDABLE_VIDEO'
    );
  }
};

/**
 * שליפת סרטון בודד לפי מזהה (כולל פרטי ערוץ וקטגוריה)
 */
export const getVideoById = async (videoId) => {
  if (!mongoose.Types.ObjectId.isValid(videoId)) {
    return null;
  }

  const video = await Video.findOne({ _id: videoId, deletedAt: null })
    .populate('channelId')
    .populate('categoryId');

  if (!video || !video.channelId || video.channelId.isBlocked) {
    return null;
  }

  return video;
};

/**
 * פרסום סרטון YouTube חדש לערוץ
 */
export const createVideo = async (user, videoData) => {
  const { title, description, categoryId, tags, youtubeUrl, status } = videoData;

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
      isEmbeddable: true,
      lastEmbedCheckAt: new Date(),
      status: status === 'draft' ? 'draft' : 'published',
    });

    return newVideo;
  } catch (err) {
    if (err.code === 11000) {
      throw new AppError('סרטון YouTube זה כבר קיים במערכת', 409, 'CONFLICT');
    }
    throw err;
  }
};

/**
 * עדכון פרטי סרטון קיים (כותרת, תיאור, קטגוריה, תגיות, סטטוס)
 */
export const updateVideo = async (videoId, updateData) => {
  if (!mongoose.Types.ObjectId.isValid(videoId)) {
    throw new AppError('מזהה סרטון לא תקין', 400, 'VALIDATION_ERROR');
  }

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

  return updatedVideo;
};

/**
 * מחיקה רכה של סרטון + עדכון lastVideoDeletedAt בסכמת היוצר
 */
export const deleteVideo = async (videoId, userId) => {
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

  await User.findByIdAndUpdate(userId, {
    $set: { lastVideoDeletedAt: new Date() },
  });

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

/**
 * סריקה אוטומטית של סרטונים מפורסמים שלא נבדקו ב-24 השעות האחרונות
 */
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
      console.error(`שגיאה בבדיקת הטמעה לסרטון ${v._id}:`, err?.message || err);
    }
  }

  return { checked: videosToCheck.length, blocked: blockedCount };
};
/**
 * שליפת סרטונים מומלצים/קשורים סביב סרטון נוכחי (מאותה קטגוריה או מאותו ערוץ)
 */
export const getRelatedVideos = async (videoId, limit = 10) => {
  if (!mongoose.Types.ObjectId.isValid(videoId)) {
    throw new AppError('מזהה סרטון לא תקין', 400, 'VALIDATION_ERROR');
  }

  // 1. איתור הסרטון הנוכחי כדי לדעת קטגוריה וערוץ
  const currentVideo = await Video.findOne({ _id: videoId, deletedAt: null });
  if (!currentVideo) {
    throw new AppError('הסרטון המבוקש לא נמצא', 404, 'NOT_FOUND');
  }

  // 2. איתור ערוצים חסומים או מחוקים
  const blockedChannels = await Channel.find({
    $or: [{ isBlocked: true }, { deletedAt: { $ne: null } }],
  })
    .select('_id')
    .lean();
  const blockedChannelIds = blockedChannels.map((c) => c._id);

  // 3. שאילתת איתור סרטונים מאותה קטגוריה או מאותו ערוץ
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

  // ערבוב אקראי (Random Shuffle)
  const shuffled = relatedVideos.sort(() => 0.5 - Math.random());

  // 4. אם אין מספיק סרטונים מאותו ערוץ/קטגוריה - השלמה מסרטונים כלליים מפורסמים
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