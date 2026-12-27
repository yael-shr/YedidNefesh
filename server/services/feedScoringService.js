import { CATEGORY_PROFILE_CONFIG, clamp, getAgeDays, getIdString } from './categoryProfileService.js';

const rawFollowerWeight = process.env.FOLLOWER_WEIGHT?.trim();

export const FEED_SCORING_CONFIG = {
  defaultLimit: 30,
  maxFeedItems: 150,
  subscriptionBoost:
    rawFollowerWeight !== undefined &&
    rawFollowerWeight !== '' &&
    Number.isFinite(Number(rawFollowerWeight))
      ? clamp(Number(rawFollowerWeight) / 100, 0, 0.7)
      : 0.55,
  channelWatchStep: 0.12,
  channelWatchCap: 0.35,
  channelLikeStep: 0.15,
  channelLikeCap: 0.3,
  channelDislikeStep: 0.35,
  channelDislikeCap: 0.7,
  popViewsWeight: 0.45,
  popLikesWeight: 0.55,
  popDislikePenaltyFactor: 0.8,
  recencyDecayDays: 14,
  personalizedWeights: { chan: 0.35, cat: 0.3, pop: 0.2, rec: 0.15 },
  defaultWeights: { chan: 0, cat: 0, pop: 0.7, rec: 0.3 },
  directDislikeFactor: 0.1,
  directDislikeNegativeShift: 0.5,
  watchedUnlikedFactor: 0.4,
  watchedUnlikedNegativeShift: 0.2,
  watchedLikedFactor: 0.6,
  watchedLikedNegativeShift: 0.1,
  unwatchedLikeBonus: 0.1,
};

export function applyPenalty(score, factor, negativeShift) {
  return score > 0 ? score * factor : score - negativeShift;
}

export function getOrCreateChannelStats(map, channelId) {
  if (!map.has(channelId)) {
    map.set(channelId, {
      weightedWatches: 0,
      weightedLikes: 0,
      weightedDislikes: 0,
    });
  }
  return map.get(channelId);
}

export function calculateMaxLogValues(videos) {
  let maxLogViews = 1;
  let maxLogLikes = 1;

  for (const video of videos) {
    const views = Math.max(0, Number(video.viewsCount) || 0);
    const likes = Math.max(0, Number(video.likesCount) || 0);
    maxLogViews = Math.max(maxLogViews, Math.log10(views + 1));
    maxLogLikes = Math.max(maxLogLikes, Math.log10(likes + 1));
  }

  return { maxLogViews, maxLogLikes };
}
