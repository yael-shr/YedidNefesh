import mongoose from 'mongoose';
import Like from '../models/Social/Like.js';
import Video from '../models/Content/Video.js';
import Comment from '../models/Social/Comment.js';
import { AppError } from '../utils/responseEnvelope.js';

const TARGET_MODELS = {
  video: Video,
  comment: Comment,
};

async function adjustLikesCount(targetType, targetId, delta) {
  const TargetModel = TARGET_MODELS[targetType];
  if (!TargetModel) return 0;

  if (delta > 0) {
    const updated = await TargetModel.findOneAndUpdate(
      { _id: targetId, deletedAt: null },
      { $inc: { likesCount: 1 } },
      { new: true }
    );
    return updated ? updated.likesCount : 0;
  }

  const updated = await TargetModel.findOneAndUpdate(
    { _id: targetId, deletedAt: null, likesCount: { $gt: 0 } },
    { $inc: { likesCount: -1 } },
    { new: true }
  );

  if (updated) {
    return updated.likesCount;
  }

  const current = await TargetModel.findById(targetId).select('likesCount');
  return current ? Math.max(0, current.likesCount) : 0;
}

export async function toggleLike({ userId, targetType, targetId }) {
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

  const TargetModel = TARGET_MODELS[targetType];
  const targetDoc = await TargetModel.findOne({ _id: targetId, deletedAt: null }).select(
    '_id likesCount'
  );

  if (!targetDoc) {
    throw new AppError('הפריט המבוקש לא נמצא', 404, 'NOT_FOUND');
  }

  const query = { userId, targetType, targetId };
  const existingLike = await Like.findOne(query);

  if (existingLike) {
    await Like.deleteOne({ _id: existingLike._id });
    const likesCount = await adjustLikesCount(targetType, targetId, -1);
    return {
      liked: false,
      likesCount,
      targetType,
      targetId,
    };
  }

  try {
    await Like.create(query);
  } catch (error) {
    if (error?.code === 11000) {
      const currentDoc = await TargetModel.findById(targetId).select('likesCount');
      return {
        liked: true,
        likesCount: currentDoc ? currentDoc.likesCount : targetDoc.likesCount,
        targetType,
        targetId,
      };
    }
    throw error;
  }

  const likesCount = await adjustLikesCount(targetType, targetId, 1);
  return {
    liked: true,
    likesCount,
    targetType,
    targetId,
  };
}