import mongoose from 'mongoose';
import Reaction from '../models/Social/Reaction.js';
import Video from '../models/Content/Video.js';
import Comment from '../models/Social/Comment.js';
import { AppError } from '../utils/responseEnvelope.js';

const TARGET_MODELS = {
  video: Video,
  comment: Comment,
};

const VALID_REACTION_TYPES = ['like', 'dislike'];

async function adjustLikesCount(targetType, targetId, delta) {
  const TargetModel = TARGET_MODELS[targetType];
  if (!TargetModel || !delta) {
    const current = await TargetModel?.findById(targetId).select('likesCount');
    return current ? Math.max(0, current.likesCount) : 0;
  }

  if (delta > 0) {
    const updated = await TargetModel.findOneAndUpdate(
      { _id: targetId, deletedAt: null },
      { $inc: { likesCount: delta } },
      { new: true }
    );
    return updated ? Math.max(0, updated.likesCount) : 0;
  }

  const updated = await TargetModel.findOneAndUpdate(
    { _id: targetId, deletedAt: null, likesCount: { $gt: 0 } },
    { $inc: { likesCount: delta } },
    { new: true }
  );

  if (updated) {
    return Math.max(0, updated.likesCount);
  }

  const current = await TargetModel.findById(targetId).select('likesCount');
  return current ? Math.max(0, current.likesCount) : 0;
}

function buildReactionResponse({
  reactionType,
  likesCount,
  dislikesCount,
  targetType,
  targetId,
}) {
  return {
    liked: reactionType === 'like',
    disliked: reactionType === 'dislike',
    reactionType, // 'like' | 'dislike' | null
    likesCount,
    ...(typeof dislikesCount === 'number' ? { dislikesCount } : {}),
    targetType,
    targetId,
  };
}

export async function getReactionState({
  userId,
  targetType = 'video',
  targetId,
  includeDislikesCount = false,
}) {
  if (!['video', 'comment'].includes(targetType)) {
    throw new AppError(
      'סוג היעד (targetType) חייב להיות video או comment',
      400,
      'VALIDATION_ERROR'
    );
  }

  if (!targetId || !mongoose.Types.ObjectId.isValid(targetId)) {
    throw new AppError('מזהה יעד (targetId) אינו תקין', 400, 'VALIDATION_ERROR');
  }

  const TargetModel = TARGET_MODELS[targetType];
  const targetDoc = await TargetModel.findOne({ _id: targetId, deletedAt: null }).select(
    '_id likesCount'
  );

  if (!targetDoc) {
    throw new AppError('הפריט המבוקש לא נמצא', 404, 'NOT_FOUND');
  }

  let reactionType = null;
  if (userId && mongoose.Types.ObjectId.isValid(userId)) {
    const existing = await Reaction.findOne({ userId, targetType, targetId }).select('type');
    reactionType = existing?.type ?? null;
  }

  const dislikesCount = includeDislikesCount
    ? await Reaction.countDocuments({ targetType, targetId, type: 'dislike' })
    : undefined;

  return buildReactionResponse({
    reactionType,
    likesCount: Math.max(0, targetDoc.likesCount || 0),
    dislikesCount,
    targetType,
    targetId,
  });
}

export async function toggleReaction({ userId, targetType, targetId, type = 'like' }) {
  if (!userId) {
    throw new AppError('נדרשת התחברות לביצוע פעולה זו', 401, 'UNAUTHORIZED');
  }

  if (!['video', 'comment'].includes(targetType)) {
    throw new AppError(
      'סוג היעד (targetType) חייב להיות video או comment',
      400,
      'VALIDATION_ERROR'
    );
  }

  if (!targetId || !mongoose.Types.ObjectId.isValid(targetId)) {
    throw new AppError('מזהה יעד (targetId) אינו תקין', 400, 'VALIDATION_ERROR');
  }

  if (!VALID_REACTION_TYPES.includes(type)) {
    throw new AppError(
      'סוג התגובה (type) חייב להיות like או dislike',
      400,
      'VALIDATION_ERROR'
    );
  }

  const TargetModel = TARGET_MODELS[targetType];
  const targetDoc = await TargetModel.findOne({ _id: targetId, deletedAt: null }).select(
    '_id likesCount'
  );

  if (!targetDoc) {
    throw new AppError('הפריט המבוקש לא נמצא', 404, 'NOT_FOUND');
  }

  const query = { userId, targetType, targetId };
  const existing = await Reaction.findOne(query);

  // 1. אותה תגובה כבר קיימת -> ביטול (מחיקה)
  if (existing && existing.type === type) {
    await Reaction.deleteOne({ _id: existing._id });
    const delta = type === 'like' ? -1 : 0;
    const likesCount = await adjustLikesCount(targetType, targetId, delta);

    return buildReactionResponse({
      reactionType: null,
      likesCount,
      targetType,
      targetId,
    });
  }

  // 2. קיימת תגובה מסוג אחר -> החלפה (like <-> dislike)
  if (existing) {
    const previousType = existing.type;
    existing.type = type;
    await existing.save();

    let delta = 0;
    if (previousType === 'like' && type === 'dislike') delta = -1;
    if (previousType === 'dislike' && type === 'like') delta = 1;

    const likesCount = await adjustLikesCount(targetType, targetId, delta);

    return buildReactionResponse({
      reactionType: type,
      likesCount,
      targetType,
      targetId,
    });
  }

  // 3. אין תגובה קודמת -> יצירה חדשה
  try {
    await Reaction.create({ ...query, type });
  } catch (error) {
    if (error?.code === 11000) {
      const currentReaction = await Reaction.findOne(query);
      const currentDoc = await TargetModel.findById(targetId).select('likesCount');
      const currentType = currentReaction?.type || type;

      return buildReactionResponse({
        reactionType: currentType,
        likesCount: currentDoc ? currentDoc.likesCount : targetDoc.likesCount,
        targetType,
        targetId,
      });
    }
    throw error;
  }

  const delta = type === 'like' ? 1 : 0;
  const likesCount = await adjustLikesCount(targetType, targetId, delta);

  return buildReactionResponse({
    reactionType: type,
    likesCount,
    targetType,
    targetId,
  });
}

export const toggleLike = toggleReaction;