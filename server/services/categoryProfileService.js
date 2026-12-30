import mongoose from 'mongoose';
import { logger } from '../utils/logger.js';
import User from '../models/Core/User.js';
import WatchHistory from '../models/Social/WatchHistory.js';
import Reaction from '../models/Social/Reaction.js';
import Video from '../models/Content/Video.js';
import '../models/Core/Category.js';

export const CATEGORY_PROFILE_CONFIG = {
  HISTORY_WINDOW_DAYS: 30,
  REACTION_WINDOW_DAYS: 60,
  WATCH_DECAY_DAYS: 30,
  REACTION_DECAY_DAYS: 45,
  MANUAL_BASE_SCORE: 0.6,
  WATCH_STEP: 0.1,
  WATCH_CAP: 0.3,
  LIKE_STEP: 0.15,
  LIKE_CAP: 0.3,
  DISLIKE_STEP: 0.22,
  DISLIKE_CAP: 0.45,
  AUTO_ADD_MIN_SCORE: 0.18,
  HISTORY_LIMIT: 100,
  REACTION_LIMIT: 200,
};

export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export function getIdString(ref) {
  if (!ref) return '';
  return ref._id ? String(ref._id) : String(ref);
}

export function getAgeDays(dateValue, nowMs = Date.now()) {
  if (!dateValue) return null;
  const time = new Date(dateValue).getTime();
  if (!Number.isFinite(time)) return null;
  return Math.max(0, (nowMs - time) / (1000 * 60 * 60 * 24));
}

function getOrCreateStats(map, catId) {
  if (!map.has(catId)) {
    map.set(catId, {
      watchCount: 0,
      weightedWatches: 0,
      likeCount: 0,
      weightedLikes: 0,
      dislikeCount: 0,
      weightedDislikes: 0,
    });
  }
  return map.get(catId);
}

export function buildEffectiveCategoryProfile({
  manualCategoryIds = [],
  historyEntries = [],
  reactions = [],
  reactedVideoMap = new Map(),
  nowMs = Date.now(),
} = {}) {
  const cfg = CATEGORY_PROFILE_CONFIG;
  const manualSet = new Set(manualCategoryIds.map(getIdString).filter(Boolean));
  const statsByCategory = new Map();

  for (const entry of historyEntries) {
    const video = entry?.videoId;
    if (!video || video.deletedAt) continue;

    const catId = getIdString(video.categoryId);
    if (!catId) continue;

    const ageDays = getAgeDays(entry.watchedAt || entry.updatedAt || entry.createdAt, nowMs);
    if (ageDays !== null && ageDays > cfg.HISTORY_WINDOW_DAYS) continue;

    const decay = ageDays === null ? 1 : Math.exp(-ageDays / cfg.WATCH_DECAY_DAYS);
    const stats = getOrCreateStats(statsByCategory, catId);
    stats.watchCount += 1;
    stats.weightedWatches += decay;
  }

  for (const reaction of reactions) {
    const targetId = getIdString(reaction?.targetId);
    if (!targetId) continue;

    const video = reactedVideoMap.get(targetId);
    if (!video || video.deletedAt) continue;

    const catId = getIdString(video.categoryId);
    if (!catId) continue;

    const ageDays = getAgeDays(reaction.updatedAt || reaction.createdAt, nowMs);
    if (ageDays !== null && ageDays > cfg.REACTION_WINDOW_DAYS) continue;

    const decay = ageDays === null ? 1 : Math.exp(-ageDays / cfg.REACTION_DECAY_DAYS);
    const stats = getOrCreateStats(statsByCategory, catId);

    if (reaction.type === 'like') {
      stats.likeCount += 1;
      stats.weightedLikes += decay;
    } else if (reaction.type === 'dislike') {
      stats.dislikeCount += 1;
      stats.weightedDislikes += decay;
    }
  }

  const autoSet = new Set();
  const effectiveSet = new Set();
  const detailsByCategory = new Map();
  const allCategoryIds = new Set([...manualSet, ...statsByCategory.keys()]);

  for (const catId of allCategoryIds) {
    const stats = statsByCategory.get(catId) || {
      watchCount: 0,
      weightedWatches: 0,
      likeCount: 0,
      weightedLikes: 0,
      dislikeCount: 0,
      weightedDislikes: 0,
    };

    const watchContrib = Math.min(cfg.WATCH_CAP, stats.weightedWatches * cfg.WATCH_STEP);
    const likeContrib = Math.min(cfg.LIKE_CAP, stats.weightedLikes * cfg.LIKE_STEP);
    const dislikePenalty = Math.min(cfg.DISLIKE_CAP, stats.weightedDislikes * cfg.DISLIKE_STEP);
    const netDynamic = watchContrib + likeContrib - dislikePenalty;

    const isManual = manualSet.has(catId);
    const isAutoPreferred = !isManual && netDynamic >= cfg.AUTO_ADD_MIN_SCORE;

    if (isAutoPreferred) autoSet.add(catId);
    if (isManual || isAutoPreferred) effectiveSet.add(catId);

    let score = 0;
    if (isManual) {
      score = clamp(cfg.MANUAL_BASE_SCORE + netDynamic, -1, 1);
    } else if (isAutoPreferred) {
      score = clamp(netDynamic, -1, 1);
    } else {
      score = clamp(Math.min(0, netDynamic), -1, 1);
    }

    let status = 'neutral';
    if (isManual) status = 'manual';
    else if (isAutoPreferred) status = 'auto';
    else if (score < 0) status = 'negative';
    else if (netDynamic > 0) status = 'below_threshold';

    detailsByCategory.set(catId, {
      categoryId: catId,
      score,
      isManual,
      isAutoPreferred,
      isEffective: isManual || isAutoPreferred,
      status,
      watchCount: stats.watchCount,
      weightedWatches: stats.weightedWatches,
      watchContrib,
      likeCount: stats.likeCount,
      weightedLikes: stats.weightedLikes,
      likeContrib,
      dislikeCount: stats.dislikeCount,
      weightedDislikes: stats.weightedDislikes,
      dislikePenalty,
      netDynamic,
    });
  }

  return {
    manualCategoryIds: manualSet,
    autoCategoryIds: autoSet,
    effectiveCategoryIds: effectiveSet,
    detailsByCategory,
  };
}

export async function getEffectiveCategoryProfile(userId) {
  if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
    return buildEffectiveCategoryProfile();
  }

  const cfg = CATEGORY_PROFILE_CONFIG;
  const [user, historyEntries, reactions] = await Promise.all([
    User.findById(userId)
      .select('preferredCategories')
      .lean()
      .catch((err) => {
        logger.warn('User query failed in categoryProfileService', { message: err.message });
        return null;
      }),
    WatchHistory.find({ userId })
      .sort({ watchedAt: -1 })
      .limit(cfg.HISTORY_LIMIT)
      .populate('videoId', 'categoryId deletedAt')
      .lean()
      .catch((err) => {
        logger.warn('WatchHistory query failed in categoryProfileService', { message: err.message });
        return [];
      }),
    Reaction.find({ userId, targetType: 'video' })
      .sort({ updatedAt: -1 })
      .limit(cfg.REACTION_LIMIT)
      .select('targetId type createdAt updatedAt')
      .lean()
      .catch((err) => {
        logger.warn('Reaction query failed in categoryProfileService', { message: err.message });
        return [];
      }),
  ]);

  const reactedVideoMap = new Map();
  const validReactedIds = [...new Set(reactions.map((r) => getIdString(r.targetId)))].filter((id) =>
    mongoose.Types.ObjectId.isValid(id)
  );

  if (validReactedIds.length > 0) {
    const videos = await Video.find({ _id: { $in: validReactedIds } })
      .select('categoryId deletedAt')
      .lean()
      .catch((err) => {
        logger.warn('Reacted videos query failed in categoryProfileService', { message: err.message });
        return [];
      });

    for (const v of videos) {
      reactedVideoMap.set(getIdString(v), v);
    }
  }

  return buildEffectiveCategoryProfile({
    manualCategoryIds: user?.preferredCategories || [],
    historyEntries,
    reactions,
    reactedVideoMap,
  });
}