import mongoose from 'mongoose';
import ForumTopic from '../models/Social/ForumTopic.js';
import ForumPost from '../models/Social/ForumPost.js';
import Video from '../models/Content/Video.js';
import Channel from '../models/Core/Channel.js';
import { AppError } from '../utils/responseEnvelope.js';

export function computeTopicStatus(opensAt, closesAt, now = new Date()) {
  const openTime = new Date(opensAt).getTime();
  const closeTime = new Date(closesAt).getTime();
  const currentTime = now.getTime();

  if (currentTime < openTime) return 'scheduled';
  if (currentTime > closeTime) return 'closed';
  return 'active';
}

async function assertCanManageVideoForum(videoId, user) {
  if (!mongoose.Types.ObjectId.isValid(videoId)) {
    throw new AppError('מזהה סרטון לא תקין', 400, 'INVALID_ID');
  }

  const video = await Video.findOne({ _id: videoId, deletedAt: null }).lean();
  if (!video) {
    throw new AppError('הסרטון לא נמצא', 404, 'NOT_FOUND');
  }

  if (Array.isArray(user?.roles) && user.roles.includes('admin')) {
    return video;
  }

  const channel = await Channel.findOne({
    _id: video.channelId,
    deletedAt: null,
  }).lean();

  const userId = String(user?._id || user?.id || '');
  const isOwner =
    Boolean(user?.hasChannel) &&
    Boolean(channel) &&
    String(channel.ownerId) === userId;

  if (!isOwner) {
    throw new AppError(
      'רק בעל הערוץ של הסרטון או מנהל מערכת רשאים לפתוח נושא דיון',
      403,
      'FORBIDDEN'
    );
  }

  return video;
}

export async function getTopicsByVideoId(videoId) {
  if (!mongoose.Types.ObjectId.isValid(videoId)) {
    throw new AppError('מזהה סרטון לא תקין', 400, 'INVALID_ID');
  }

  const videoExists = await Video.exists({ _id: videoId, deletedAt: null });
  if (!videoExists) {
    throw new AppError('הסרטון לא נמצא', 404, 'NOT_FOUND');
  }

  const now = new Date();
  const topics = await ForumTopic.find({ videoId, deletedAt: null })
    .populate('authorId', 'username displayName avatarUrl')
    .sort({ opensAt: -1 })
    .lean();

  const topicIds = topics.map((t) => t._id);
  const posts = await ForumPost.find({
    topicId: { $in: topicIds },
    deletedAt: null,
  })
    .populate('authorId', 'username displayName avatarUrl')
    .sort({ createdAt: 1 })
    .lean();

  const postsByTopicId = new Map();
  for (const post of posts) {
    const key = String(post.topicId);
    if (!postsByTopicId.has(key)) postsByTopicId.set(key, []);
    postsByTopicId.get(key).push(post);
  }

  const bulkUpdates = [];
  const enrichedTopics = topics.map((topic) => {
    const currentStatus = computeTopicStatus(topic.opensAt, topic.closesAt, now);
    if (topic.status !== currentStatus) {
      bulkUpdates.push({
        updateOne: {
          filter: { _id: topic._id },
          update: { $set: { status: currentStatus } },
        },
      });
    }
    return {
      ...topic,
      status: currentStatus,
      posts: postsByTopicId.get(String(topic._id)) || [],
    };
  });

  if (bulkUpdates.length > 0) {
    ForumTopic.bulkWrite(bulkUpdates).catch(() => {});
  }

  return enrichedTopics;
}

export async function createTopic({
  videoId,
  user,
  title,
  description = '',
  opensAt,
  closesAt,
}) {
  await assertCanManageVideoForum(videoId, user);

  const trimmedTitle = typeof title === 'string' ? title.trim() : '';
  if (trimmedTitle.length < 3 || trimmedTitle.length > 150) {
    throw new AppError(
      'כותרת הנושא חייבת להכיל בין 3 ל-150 תווים',
      400,
      'VALIDATION_ERROR'
    );
  }

  const openDate = new Date(opensAt);
  const closeDate = new Date(closesAt);
  if (Number.isNaN(openDate.getTime()) || Number.isNaN(closeDate.getTime())) {
    throw new AppError('יש להזין תאריכי פתיחה וסגירה תקינים', 400, 'VALIDATION_ERROR');
  }
  if (closeDate <= openDate) {
    throw new AppError('מועד הסגירה חייב להיות מאוחר ממועד הפתיחה', 400, 'VALIDATION_ERROR');
  }

  const authorId = user._id || user.id;
  const status = computeTopicStatus(openDate, closeDate, new Date());

  const topic = await ForumTopic.create({
    videoId,
    authorId,
    title: trimmedTitle,
    description: typeof description === 'string' ? description.trim().slice(0, 1000) : '',
    opensAt: openDate,
    closesAt: closeDate,
    status,
  });

  const populated = await ForumTopic.findById(topic._id)
    .populate('authorId', 'username displayName avatarUrl')
    .lean();

  return { ...populated, posts: [] };
}

export async function createPost({ topicId, authorId, content }) {
  if (!mongoose.Types.ObjectId.isValid(topicId)) {
    throw new AppError('מזהה נושא דיון לא תקין', 400, 'INVALID_ID');
  }

  const trimmedContent = typeof content === 'string' ? content.trim() : '';
  if (!trimmedContent) {
    throw new AppError('תוכן ההודעה אינו יכול להיות ריק', 400, 'VALIDATION_ERROR');
  }
  if (trimmedContent.length > 2000) {
    throw new AppError('ההודעה ארוכה מדי (מקסימום 2000 תווים)', 400, 'VALIDATION_ERROR');
  }

  const topic = await ForumTopic.findOne({ _id: topicId, deletedAt: null });
  if (!topic) {
    throw new AppError('נושא הפורום לא נמצא', 404, 'NOT_FOUND');
  }

  const currentStatus = computeTopicStatus(topic.opensAt, topic.closesAt, new Date());
  if (topic.status !== currentStatus) {
    topic.status = currentStatus;
    await topic.save();
  }

  if (currentStatus !== 'active') {
    throw new AppError(
      currentStatus === 'scheduled'
        ? 'הדיון טרם נפתח — לא ניתן לפרסם הודעות כעת'
        : 'הדיון נעול — לא ניתן לפרסם הודעות נוספות',
      403,
      'FORUM_NOT_ACTIVE'
    );
  }

  const post = await ForumPost.create({
    topicId,
    authorId,
    content: trimmedContent,
  });

  const populatedPost = await ForumPost.findById(post._id)
    .populate('authorId', 'username displayName avatarUrl')
    .lean();

  return {
    post: populatedPost,
    videoId: String(topic.videoId),
  };
}