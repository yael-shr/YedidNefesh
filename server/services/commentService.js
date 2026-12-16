import mongoose from 'mongoose';
import Comment from '../models/Social/Comment.js';
import Video from '../models/Content/Video.js';
import User from '../models/Core/User.js';
import { AppError } from '../utils/responseEnvelope.js';

const MAX_COMMENT_DEPTH = 2;

/**
 * חילוץ תיוגי @username מתוך טקסט התגובה ואימותם מול משתמשים קיימים ופעילים
 */
async function resolveTaggedUserIds(text) {
  const matches = [...text.matchAll(/(?:^|\s)@([a-zA-Z0-9_.-]{2,30})/g)];
  if (matches.length === 0) return [];

  const usernames = [...new Set(matches.map((m) => m[1]))];

  const users = await User.find({
    username: { $in: usernames },
    deletedAt: null,
    isAccountBlocked: { $ne: true },
  })
    .collation({ locale: 'en', strength: 2 }) // התאמה לא תלויה ברישיות (case-insensitive)
    .select('_id')
    .lean();

  return users.map((u) => u._id);
}

/**
 * שליפת עץ התגובות לסרטון (עד 2 רמות עומק)
 */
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

  // הצמדת תגובות ההמשך (רמה 2) לתגובת השורש המתאימה, וסידור מהחדש לישן ברמה 1
  for (const root of rootComments) {
    root.replies = repliesByParentId.get(String(root._id)) || [];
  }

  rootComments.reverse();
  return rootComments;
}

/**
 * יצירת תגובה חדשה (תומך בעומק מקסימלי של 2 רמות ובחילוץ תיוגי @username)
 */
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

  const video = await Video.findOne({ _id: videoId, deletedAt: null }).select('_id').lean();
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

    // אכיפת מקסימום 2 רמות: אם מגיבים לתגובה שכבר נמצאת ברמה 2,
    // מצמידים אותה לאותו שורש (רמה 1) כך שתישאר ברמה 2.
    if (parentComment.depth >= MAX_COMMENT_DEPTH || parentComment.parentCommentId) {
      resolvedParentId = parentComment.parentCommentId || parentComment._id;
    } else {
      resolvedParentId = parentComment._id;
    }
    depth = MAX_COMMENT_DEPTH;
  }

  const taggedUserIds = await resolveTaggedUserIds(trimmedText);

  const created = await Comment.create({
    videoId,
    authorId,
    parentCommentId: resolvedParentId,
    depth,
    text: trimmedText,
    taggedUserIds,
  });

  const populated = await Comment.findById(created._id)
    .populate('authorId', 'username displayName avatarUrl')
    .populate('taggedUserIds', 'username displayName avatarUrl')
    .lean();

  return populated;
}