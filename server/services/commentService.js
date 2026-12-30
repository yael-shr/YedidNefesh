import mongoose from 'mongoose';
import Comment from '../models/Social/Comment.js';
import Notification from '../models/Social/Notification.js';
import Video from '../models/Content/Video.js';
import User from '../models/Core/User.js';
import { AppError } from '../utils/responseEnvelope.js';

const MAX_COMMENT_DEPTH = 2;

async function resolveTaggedUserIds(text) {
  const matches = [...text.matchAll(/(?:^|\s)@([a-zA-Z0-9_.-]{2,30})/g)];
  if (matches.length === 0) return [];

  const usernames = [...new Set(matches.map((m) => m[1]))];

  const users = await User.find({
    username: { $in: usernames },
    deletedAt: null,
    isAccountBlocked: { $ne: true },
  })
    .collation({ locale: 'en', strength: 2 })
    .select('_id username displayName')
    .lean();

  return users;
}

export async function getCommentsByVideoId(videoId) {
  if (!mongoose.Types.ObjectId.isValid(videoId)) {
    throw new AppError('מזהה סרטון לא תקין', 400, 'INVALID_ID');
  }

  const videoExists = await Video.exists({ _id: videoId, deletedAt: null });
  if (!videoExists) {
    throw new AppError('הסרטון לא נמצא', 404, 'NOT_FOUND');
  }

  const allComments = await Comment.find({ videoId, deletedAt: null })
    .populate('authorId', 'username displayName avatarUrl')
    .populate('taggedUserIds', 'username displayName avatarUrl')
    .sort({ createdAt: 1 })
    .lean();

  const rootComments = [];
  const repliesByParentId = new Map();

  for (const comment of allComments) {
    if (!comment.parentCommentId) {
      rootComments.push({ ...comment, replies: [] });
    } else {
      const parentKey = String(comment.parentCommentId);
      if (!repliesByParentId.has(parentKey)) {
        repliesByParentId.set(parentKey, []);
      }
      repliesByParentId.get(parentKey).push(comment);
    }
  }

  for (const root of rootComments) {
    root.replies = repliesByParentId.get(String(root._id)) || [];
  }

  rootComments.reverse();
  return rootComments;
}

export async function createComment({ videoId, authorId, text, parentCommentId = null }) {
  if (!mongoose.Types.ObjectId.isValid(videoId)) {
    throw new AppError('מזהה סרטון לא תקין', 400, 'INVALID_ID');
  }

  const trimmedText = typeof text === 'string' ? text.trim() : '';
  if (!trimmedText) {
    throw new AppError('תוכן התגובה אינו יכול להיות ריק', 400, 'VALIDATION_ERROR');
  }
  if (trimmedText.length > 1000) {
    throw new AppError('התגובה ארוכה מדי (מקסימום 1000 תווים)', 400, 'VALIDATION_ERROR');
  }

  const video = await Video.findOne({ _id: videoId, deletedAt: null })
    .select('_id title')
    .lean();
  if (!video) {
    throw new AppError('הסרטון לא נמצא', 404, 'NOT_FOUND');
  }

  let resolvedParentId = null;
  let depth = 1;

  if (parentCommentId) {
    if (!mongoose.Types.ObjectId.isValid(parentCommentId)) {
      throw new AppError('מזהה תגובת אב לא תקין', 400, 'INVALID_ID');
    }

    const parentComment = await Comment.findOne({
      _id: parentCommentId,
      videoId,
      deletedAt: null,
    })
      .select('_id parentCommentId depth')
      .lean();

    if (!parentComment) {
      throw new AppError('תגובת האב לא נמצאה', 404, 'NOT_FOUND');
    }

    if (parentComment.depth >= MAX_COMMENT_DEPTH || parentComment.parentCommentId) {
      resolvedParentId = parentComment.parentCommentId || parentComment._id;
    } else {
      resolvedParentId = parentComment._id;
    }
    depth = MAX_COMMENT_DEPTH;
  }

  const taggedUsers = await resolveTaggedUserIds(trimmedText);
  const taggedUserIds = taggedUsers.map((u) => u._id);

  const created = await Comment.create({
    videoId,
    authorId,
    parentCommentId: resolvedParentId,
    depth,
    text: trimmedText,
    taggedUserIds,
  });
  await Video.updateOne({ _id: videoId }, { $inc: { commentsCount: 1 } });

  const recipientsToNotify = taggedUsers.filter(
    (u) => String(u._id) !== String(authorId)
  );

  let createdNotifications = [];

  if (recipientsToNotify.length > 0) {
    const sender = await User.findById(authorId)
      .select('displayName username avatarUrl')
      .lean();
    const senderLabel = sender?.displayName || sender?.username || 'משתמש';
    const videoLabel = video?.title ? ` בסרטון "${video.title}"` : '';

    const inserted = await Notification.insertMany(
      recipientsToNotify.map((recipient) => ({
        recipientId: recipient._id,
        senderId: authorId,
        type: 'comment_tag',
        videoId,
        commentId: created._id,
        message: `${senderLabel} תייג/ה אותך בתגובה${videoLabel}`.slice(0, 500),
        isRead: false,
      }))
    );

    const insertedIds = inserted.map((n) => n._id);
    createdNotifications = await Notification.find({ _id: { $in: insertedIds } })
      .populate('senderId', 'username displayName avatarUrl')
      .populate('videoId', 'title')
      .lean();
  }

  const populated = await Comment.findById(created._id)
    .populate('authorId', 'username displayName avatarUrl')
    .populate('taggedUserIds', 'username displayName avatarUrl')
    .lean();

  return {
    comment: { ...populated, replies: [] },
    notifications: createdNotifications,
  };
}

export async function updateComment({ videoId, commentId, userId, text }) {
  if (
    !mongoose.Types.ObjectId.isValid(videoId) ||
    !mongoose.Types.ObjectId.isValid(commentId)
  ) {
    throw new AppError('מזהה לא תקין', 400, 'INVALID_ID');
  }

  const trimmedText = typeof text === 'string' ? text.trim() : '';
  if (!trimmedText) {
    throw new AppError('תוכן התגובה אינו יכול להיות ריק', 400, 'VALIDATION_ERROR');
  }
  if (trimmedText.length > 1000) {
    throw new AppError('התגובה ארוכה מדי (מקסימום 1000 תווים)', 400, 'VALIDATION_ERROR');
  }

  const comment = await Comment.findOne({
    _id: commentId,
    videoId,
    deletedAt: null,
  });

  if (!comment) {
    throw new AppError('התגובה לא נמצאה', 404, 'NOT_FOUND');
  }

  if (String(comment.authorId) !== String(userId)) {
    throw new AppError('אין לך הרשאה לערוך תגובה זו', 403, 'FORBIDDEN');
  }

  const previousTaggedIds = new Set(
    (comment.taggedUserIds || []).map((id) => String(id))
  );

  const taggedUsers = await resolveTaggedUserIds(trimmedText);
  const taggedUserIds = taggedUsers.map((u) => u._id);

  comment.text = trimmedText;
  comment.taggedUserIds = taggedUserIds;
  await comment.save();

  const newlyTagged = taggedUsers.filter(
    (u) =>
      String(u._id) !== String(userId) && !previousTaggedIds.has(String(u._id))
  );

  let createdNotifications = [];

  if (newlyTagged.length > 0) {
    const [sender, video] = await Promise.all([
      User.findById(userId).select('displayName username avatarUrl').lean(),
      Video.findById(videoId).select('title').lean(),
    ]);
    const senderLabel = sender?.displayName || sender?.username || 'משתמש';
    const videoLabel = video?.title ? ` בסרטון "${video.title}"` : '';

    const inserted = await Notification.insertMany(
      newlyTagged.map((recipient) => ({
        recipientId: recipient._id,
        senderId: userId,
        type: 'comment_tag',
        videoId,
        commentId: comment._id,
        message: `${senderLabel} תייג/ה אותך בתגובה${videoLabel}`.slice(0, 500),
        isRead: false,
      }))
    );

    const insertedIds = inserted.map((n) => n._id);
    createdNotifications = await Notification.find({ _id: { $in: insertedIds } })
      .populate('senderId', 'username displayName avatarUrl')
      .populate('videoId', 'title')
      .lean();
  }

  const populated = await Comment.findById(comment._id)
    .populate('authorId', 'username displayName avatarUrl')
    .populate('taggedUserIds', 'username displayName avatarUrl')
    .lean();

  return {
    comment: populated,
    notifications: createdNotifications,
  };
}

export async function deleteComment({ videoId, commentId, userId, isAdmin = false }) {
  if (
    !mongoose.Types.ObjectId.isValid(videoId) ||
    !mongoose.Types.ObjectId.isValid(commentId)
  ) {
    throw new AppError('מזהה לא תקין', 400, 'INVALID_ID');
  }

  const comment = await Comment.findOne({
    _id: commentId,
    videoId,
    deletedAt: null,
  });

  if (!comment) {
    throw new AppError('התגובה לא נמצאה', 404, 'NOT_FOUND');
  }

  if (!isAdmin && String(comment.authorId) !== String(userId)) {
    throw new AppError('אין לך הרשאה למחוק תגובה זו', 403, 'FORBIDDEN');
  }

  const deletedComment = await Comment.findOneAndUpdate(
    { _id: commentId, videoId, deletedAt: null },
    { $set: { deletedAt: new Date(), deletedBy: userId } },
    { new: true }
  );

  if (!deletedComment) {
    throw new AppError('התגובה לא נמצאה', 404, 'NOT_FOUND');
  }

  await Video.updateOne({ _id: videoId }, { $inc: { commentsCount: -1 } });

  return { deletedId: deletedComment._id };
}