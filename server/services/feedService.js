import mongoose from 'mongoose';
import { logger } from '../utils/logger.js';
import Video from '../models/Content/Video.js';
import User from '../models/Core/User.js';
import Subscription from '../models/Social/Subscription.js';
import WatchHistory from '../models/Social/WatchHistory.js';
import Reaction from '../models/Social/Reaction.js';
import '../models/Core/Channel.js';
import '../models/Core/Category.js';
import {
  CATEGORY_PROFILE_CONFIG,
  buildEffectiveCategoryProfile,
  clamp,
  getAgeDays,
  getIdString,
} from './categoryProfileService.js';
import {
  FEED_SCORING_CONFIG,
  applyPenalty,
  getOrCreateChannelStats,
  calculateMaxLogValues,
} from './feedScoringService.js';

const DEFAULT_LIMIT = FEED_SCORING_CONFIG.defaultLimit;
const MAX_FEED_ITEMS = FEED_SCORING_CONFIG.maxFeedItems;
const SUBSCRIPTION_BOOST_VALUE = FEED_SCORING_CONFIG.subscriptionBoost;
const CHANNEL_WATCH_STEP = FEED_SCORING_CONFIG.channelWatchStep;
const CHANNEL_WATCH_CAP = FEED_SCORING_CONFIG.channelWatchCap;
const CHANNEL_LIKE_STEP = FEED_SCORING_CONFIG.channelLikeStep;
const CHANNEL_LIKE_CAP = FEED_SCORING_CONFIG.channelLikeCap;
const CHANNEL_DISLIKE_STEP = FEED_SCORING_CONFIG.channelDislikeStep;
const CHANNEL_DISLIKE_CAP = FEED_SCORING_CONFIG.channelDislikeCap;
const POP_VIEWS_WEIGHT = FEED_SCORING_CONFIG.popViewsWeight;
const POP_LIKES_WEIGHT = FEED_SCORING_CONFIG.popLikesWeight;
const POP_DISLIKE_PENALTY_FACTOR =
  FEED_SCORING_CONFIG.popDislikePenaltyFactor;
const RECENCY_DECAY_DAYS = FEED_SCORING_CONFIG.recencyDecayDays;
const PERSONALIZED_WEIGHTS = FEED_SCORING_CONFIG.personalizedWeights;
const DEFAULT_WEIGHTS = FEED_SCORING_CONFIG.defaultWeights;
const DIRECT_DISLIKE_FACTOR = FEED_SCORING_CONFIG.directDislikeFactor;
const DIRECT_DISLIKE_NEG_SHIFT =
  FEED_SCORING_CONFIG.directDislikeNegativeShift;
const WATCHED_UNLIKED_FACTOR =
  FEED_SCORING_CONFIG.watchedUnlikedFactor;
const WATCHED_UNLIKED_NEG_SHIFT =
  FEED_SCORING_CONFIG.watchedUnlikedNegativeShift;
const WATCHED_LIKED_FACTOR = FEED_SCORING_CONFIG.watchedLikedFactor;
const WATCHED_LIKED_NEG_SHIFT =
  FEED_SCORING_CONFIG.watchedLikedNegativeShift;
const UNWATCHED_LIKE_BONUS =
  FEED_SCORING_CONFIG.unwatchedLikeBonus;

export async function getFeed({
  userId = null,
  categoryId = null,
  page = 1,
  limit = DEFAULT_LIMIT,
} = {}) {
  const safePage = Math.max(1, Math.floor(Number(page)) || 1);
  const safeLimit = Math.min(
    DEFAULT_LIMIT,
    Math.max(1, Math.floor(Number(limit)) || DEFAULT_LIMIT)
  );
  const nowMs = Date.now();
  const cfg = CATEGORY_PROFILE_CONFIG;

  const videoFilter = {
    status: 'published',
    deletedAt: null,
  };

  const normalizedCategoryId =
    categoryId && categoryId !== 'all' ? String(categoryId) : null;

  if (normalizedCategoryId) {
    if (!mongoose.Types.ObjectId.isValid(normalizedCategoryId)) {
      return {
        items: [],
        page: safePage,
        hasMore: false,
      };
    }
    videoFilter.categoryId = normalizedCategoryId;
  }

  const candidateVideos = await Video.find(videoFilter)
    .populate('channelId', 'name ownerId popularityScore isBlocked deletedAt')
    .populate('categoryId', 'name slug isActive')
    .lean();

  const validVideos = candidateVideos.filter((v) => {
    if (!v.channelId) return true;
    return !v.channelId.isBlocked && !v.channelId.deletedAt;
  });

  const { maxLogViews, maxLogLikes } =
    calculateMaxLogValues(validVideos);

  const hasValidUser = Boolean(userId && mongoose.Types.ObjectId.isValid(userId));
  const validVideoObjectIds = validVideos.map((v) => v._id);

  // Read-only global dislike count (Video model has no dislikesCount field)
  const dislikeCountPromise =
    validVideoObjectIds.length > 0
      ? Reaction.aggregate([
          {
            $match: {
              targetType: 'video',
              targetId: { $in: validVideoObjectIds },
              type: 'dislike',
            },
          },
          {
            $group: {
              _id: '$targetId',
              count: { $sum: 1 },
            },
          },
        ]).catch((err) => {
          logger.warn('Dislike aggregate failed', { message: err.message });
          return [];
        })
      : Promise.resolve([]);

  let userDoc = null;
  let subs = [];
  let historyEntries = [];
  let videoReactions = [];
  let dislikeAgg = [];

  if (hasValidUser) {
    [userDoc, subs, historyEntries, videoReactions, dislikeAgg] = await Promise.all([
      User.findById(userId)
        .select('preferredCategories')
        .lean()
        .catch((err) => {
          logger.warn('User query failed', { message: err.message });
          return null;
        }),
      Subscription.find({ followerId: userId })
        .select('channelId')
        .lean()
        .catch((err) => {
          logger.warn('Subscription query failed', { message: err.message });
          return [];
        }),
      WatchHistory.find({ userId })
        .sort({ watchedAt: -1 })
        .limit(cfg.HISTORY_LIMIT)
        .populate('videoId', 'channelId categoryId deletedAt')
        .lean()
        .catch((err) => {
          logger.warn('WatchHistory query failed', { message: err.message });
          return [];
        }),
      Reaction.find({ userId, targetType: 'video' })
        .sort({ updatedAt: -1 })
        .limit(cfg.REACTION_LIMIT)
        .select('targetId type createdAt updatedAt')
        .lean()
        .catch((err) => {
          logger.warn('Reaction query failed', { message: err.message });
          return [];
        }),
      dislikeCountPromise,
    ]);
  } else {
    dislikeAgg = await dislikeCountPromise;
  }

  const dislikeCountByVideo = new Map(
    dislikeAgg.map((row) => [String(row._id), Number(row.count) || 0])
  );

  const reactedVideoMap = new Map();
  if (hasValidUser && videoReactions.length > 0) {
    const validReactedIds = [
      ...new Set(videoReactions.map((r) => getIdString(r.targetId))),
    ].filter((id) => mongoose.Types.ObjectId.isValid(id));

    if (validReactedIds.length > 0) {
      const reactedVideos = await Video.find({ _id: { $in: validReactedIds } })
        .select('channelId categoryId deletedAt')
        .lean()
        .catch((err) => {
          logger.warn('Reacted videos lookup failed', { message: err.message });
          return [];
        });

      for (const rv of reactedVideos) {
        reactedVideoMap.set(getIdString(rv), rv);
      }
    }
  }

  const subscribedChannelIds = new Set();
  for (const sub of subs) {
    const chanId = getIdString(sub.channelId);
    if (chanId) subscribedChannelIds.add(chanId);
  }

  const watchedVideoIds = new Set();
  const channelStatsById = new Map();

  for (const entry of historyEntries) {
    const watchedVideo = entry?.videoId;
    if (!watchedVideo || watchedVideo.deletedAt) continue;

    const vidId = getIdString(watchedVideo);
    if (vidId) watchedVideoIds.add(vidId);

    const chanId = getIdString(watchedVideo.channelId);
    if (!chanId) continue;

    const ageDays = getAgeDays(entry.watchedAt || entry.updatedAt || entry.createdAt, nowMs);
    if (ageDays !== null && ageDays > cfg.HISTORY_WINDOW_DAYS) continue;

    const decay = ageDays === null ? 1 : Math.exp(-ageDays / cfg.WATCH_DECAY_DAYS);
    const chStats = getOrCreateChannelStats(channelStatsById, chanId);
    chStats.weightedWatches += decay;
  }

  const likedVideoIds = new Set();
  const dislikedVideoIds = new Set();

  for (const reaction of videoReactions) {
    const targetId = getIdString(reaction?.targetId);
    if (!targetId) continue;

    if (reaction.type === 'like') likedVideoIds.add(targetId);
    else if (reaction.type === 'dislike') dislikedVideoIds.add(targetId);

    const rv = reactedVideoMap.get(targetId);
    if (!rv || rv.deletedAt) continue;

    const chanId = getIdString(rv.channelId);
    if (!chanId) continue;

    const ageDays = getAgeDays(reaction.updatedAt || reaction.createdAt, nowMs);
    if (ageDays !== null && ageDays > cfg.REACTION_WINDOW_DAYS) continue;

    const decay = ageDays === null ? 1 : Math.exp(-ageDays / cfg.REACTION_DECAY_DAYS);
    const chStats = getOrCreateChannelStats(channelStatsById, chanId);

    if (reaction.type === 'like') {
      chStats.weightedLikes += decay;
    } else if (reaction.type === 'dislike') {
      chStats.weightedDislikes += decay;
    }
  }

  const categoryProfile = buildEffectiveCategoryProfile({
    manualCategoryIds: userDoc?.preferredCategories || [],
    historyEntries,
    reactions: videoReactions,
    reactedVideoMap,
    nowMs,
  });

  const hasPersonalization =
    categoryProfile.manualCategoryIds.size > 0 ||
    categoryProfile.autoCategoryIds.size > 0 ||
    subscribedChannelIds.size > 0 ||
    watchedVideoIds.size > 0 ||
    likedVideoIds.size > 0 ||
    dislikedVideoIds.size > 0;

  const weights = hasPersonalization ? PERSONALIZED_WEIGHTS : DEFAULT_WEIGHTS;

  const scored = validVideos.map((video) => {
    const vidStr = getIdString(video);
    const chanStr = getIdString(video.channelId);
    const catStr = getIdString(video.categoryId);

    const chStats = channelStatsById.get(chanStr) || {
      weightedWatches: 0,
      weightedLikes: 0,
      weightedDislikes: 0,
    };
    const isSubscribed = subscribedChannelIds.has(chanStr);
    const subComponent = isSubscribed ? SUBSCRIPTION_BOOST_VALUE : 0;
    const chWatchComponent = Math.min(
      CHANNEL_WATCH_CAP,
      chStats.weightedWatches * CHANNEL_WATCH_STEP
    );
    const chLikeComponent = Math.min(
      CHANNEL_LIKE_CAP,
      chStats.weightedLikes * CHANNEL_LIKE_STEP
    );
    const chDislikePenalty = Math.min(
      CHANNEL_DISLIKE_CAP,
      chStats.weightedDislikes * CHANNEL_DISLIKE_STEP
    );
    const channelScore = hasPersonalization
      ? clamp(subComponent + chWatchComponent + chLikeComponent - chDislikePenalty, -1, 1)
      : 0;
    const channelContrib = weights.chan * channelScore;

    const catScore = hasPersonalization
      ? (categoryProfile.detailsByCategory.get(catStr)?.score ?? 0)
      : 0;
    const catContrib = weights.cat * catScore;

    const views = Math.max(0, Number(video.viewsCount) || 0);
    const likes = Math.max(0, Number(video.likesCount) || 0);
    const videoDislikes = dislikeCountByVideo.get(vidStr) || 0;
    const viewsNorm = Math.log10(views + 1) / maxLogViews;
    const likesNorm = Math.log10(likes + 1) / maxLogLikes;
    const popDislikePenalty =
      POP_DISLIKE_PENALTY_FACTOR * (videoDislikes / (likes + videoDislikes + 2));
    const popularity = clamp(
      POP_VIEWS_WEIGHT * viewsNorm + POP_LIKES_WEIGHT * likesNorm - popDislikePenalty,
      -0.5,
      1
    );
    const popContrib = weights.pop * popularity;

    const videoAgeDays = getAgeDays(video.createdAt, nowMs);
    const recency =
      videoAgeDays === null ? 0 : Math.exp(-videoAgeDays / RECENCY_DECAY_DAYS);
    const recContrib = weights.rec * recency;

    let finalScore = channelContrib + catContrib + popContrib + recContrib;

    const isDisliked = dislikedVideoIds.has(vidStr);
    const isLiked = likedVideoIds.has(vidStr);
    const alreadyWatched = watchedVideoIds.has(vidStr);

    if (isDisliked) {
      finalScore = applyPenalty(finalScore, DIRECT_DISLIKE_FACTOR, DIRECT_DISLIKE_NEG_SHIFT);
    } else if (alreadyWatched && !isLiked) {
      finalScore = applyPenalty(finalScore, WATCHED_UNLIKED_FACTOR, WATCHED_UNLIKED_NEG_SHIFT);
    } else if (alreadyWatched && isLiked) {
      finalScore = applyPenalty(finalScore, WATCHED_LIKED_FACTOR, WATCHED_LIKED_NEG_SHIFT);
    } else if (!alreadyWatched && isLiked) {
      finalScore += UNWATCHED_LIKE_BONUS;
    }

    const createdAtMs = video.createdAt ? new Date(video.createdAt).getTime() : 0;

    return {
      score: finalScore,
      createdAtMs: Number.isFinite(createdAtMs) ? createdAtMs : 0,
      item: {
        itemType: 'video',
        video: {
          _id: video._id,
          title: video.title,
          description: video.description,
          youtubeVideoId: video.youtubeVideoId,
          thumbnailUrl: video.thumbnailUrl,
          durationSec: video.durationSec,
          viewsCount: video.viewsCount,
          likesCount: video.likesCount,
          category: video.categoryId?.name || null,
          channel: video.channelId?.name || null,
          channelId: video.channelId
            ? {
                _id: video.channelId._id,
                name: video.channelId.name,
              }
            : null,
          createdAt: video.createdAt,
        },
      },
    };
  });

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return b.createdAtMs - a.createdAtMs;
  });

  const capped = scored.slice(0, MAX_FEED_ITEMS);
  const startIndex = (safePage - 1) * safeLimit;
  const paginated = capped.slice(startIndex, startIndex + safeLimit).map((entry) => entry.item);
  const hasMore = startIndex + safeLimit < capped.length;

  return {
    items: paginated,
    page: safePage,
    hasMore,
  };
}