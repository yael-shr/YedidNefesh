import mongoose from 'mongoose';
import Video from '../models/Content/Video.js';
import Channel from '../models/Core/Channel.js';
import Comment from '../models/Social/Comment.js';
import {
  getReactionState,
  toggleReaction,
} from '../services/reactionService.js';
import { getIO } from '../socket.js';

function isAdminUser(user) {
  return Boolean(
    user &&
      ((Array.isArray(user.roles) && user.roles.includes('admin')) ||
        user.role === 'admin')
  );
}

function extractOwnerId(doc) {
  if (!doc) return '';
  const raw =
    doc.userId?._id ||
    doc.userId ||
    doc.authorId?._id ||
    doc.authorId ||
    doc.author?._id ||
    doc.author ||
    doc.ownerId?._id ||
    doc.ownerId ||
    '';
  return String(raw);
}

async function canUserViewDislikesCount({ user, targetType, targetId, videoId }) {
  if (!user) return false;
  if (isAdminUser(user)) return true;

  const userId = String(user._id || user.id || '');
  if (!userId) return false;

  if (targetType === 'comment') {
    if (!targetId || !mongoose.Types.ObjectId.isValid(targetId)) {
      return false;
    }

    const comment = await Comment.findOne({ _id: targetId, deletedAt: null })
      .select('userId authorId author')
      .lean();

    return Boolean(comment && extractOwnerId(comment) === userId);
  }

  const resolvedVideoId = targetType === 'video' ? targetId : videoId;
  if (!resolvedVideoId || !mongoose.Types.ObjectId.isValid(resolvedVideoId)) {
    return false;
  }

  const video = await Video.findOne({ _id: resolvedVideoId, deletedAt: null })
    .select('channelId ownerId userId')
    .lean();

  if (!video) return false;
  if (extractOwnerId(video) === userId) return true;
  if (!video.channelId) return false;

  const channel = await Channel.findById(video.channelId)
    .select('ownerId')
    .lean();

  return Boolean(channel?.ownerId && String(channel.ownerId) === userId);
}

export async function getReaction(req, res, next) {
  try {
    const userId = req.user?._id || req.user?.id;
    const { targetType = 'video', targetId, videoId } = req.query;
    const resolvedTargetId = targetId || videoId;

    const includeDislikesCount = await canUserViewDislikesCount({
      user: req.user,
      targetType,
      targetId: resolvedTargetId,
      videoId,
    });

    const data = await getReactionState({
      userId,
      targetType,
      targetId: resolvedTargetId,
      includeDislikesCount,
    });

    return res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    return next(error);
  }
}

export async function postToggleReaction(req, res, next) {
  try {
    const userId = req.user?._id || req.user?.id;
    const { targetType, targetId, type, action, videoId } = req.body;
    const reactionType = type ?? action ?? 'like';

    const data = await toggleReaction({
      userId,
      targetType,
      targetId,
      type: reactionType,
    });

    const io = getIO();
    const resolvedVideoId =
      videoId || (targetType === 'video' ? targetId : null);

    if (io && resolvedVideoId) {
      io.to(`video:${String(resolvedVideoId)}`).emit('reaction:updated', {
        videoId: String(resolvedVideoId),
        targetType,
        targetId: String(targetId),
        likesCount: data.likesCount,
      });
    }

    return res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    return next(error);
  }
}

export const postToggleLike = postToggleReaction;