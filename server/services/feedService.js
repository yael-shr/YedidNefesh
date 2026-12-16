import Video from '../models/Content/Video.js';
import User from '../models/Core/User.js';
import Subscription from '../models/Social/Subscription.js';
import WatchHistory from '../models/Social/WatchHistory.js';
import Reaction from '../models/Social/Reaction.js';

const DEFAULT_LIMIT = 30;
const MAX_FEED_ITEMS = 150;
const FOLLOWER_WEIGHT = Number(process.env.FOLLOWER_WEIGHT) || 50;

function computeRecencyScore(createdAt) {
  if (!createdAt) return 0;
  const ageInHours = Math.max(0, (Date.now() - new Date(createdAt).getTime()) / (1000 * 60 * 60));
  return Math.max(0, 1 - ageInHours / (24 * 14));
}

function computePopularityScore(video) {
  const views = video.viewsCount || 0;
  const likes = video.likesCount || 0;
  const raw = Math.log10(views + 1) + likes * 0.05;
  return Math.min(1, raw / 6);
}

export async function getFeed({ userId = null, categoryId = null, page = 1, limit = DEFAULT_LIMIT }) {
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(DEFAULT_LIMIT, Math.max(1, Number(limit) || DEFAULT_LIMIT));

  const videoFilter = {
    status: 'published',
    deletedAt: null,
  };

  if (categoryId && categoryId !== 'all') {
    videoFilter.categoryId = categoryId;
  }

  const candidateVideos = await Video.find(videoFilter)
    .populate('channelId', 'name ownerId popularityScore isBlocked deletedAt')
    .populate('categoryId', 'name slug isActive')
    .lean();

  const validVideos = candidateVideos.filter((v) => {
    if (!v.channelId) return true;
    return !v.channelId.isBlocked && !v.channelId.deletedAt;
  });

  let preferredCategories = new Set();
  let subscribedChannelIds = new Set();
  let watchedVideoIds = new Set();
  let watchedTags = new Set();
  let likedVideoIds = new Set();
  let dislikedVideoIds = new Set();

  if (userId) {
    const [user, subs, history, videoReactions] = await Promise.all([
      User.findById(userId).select('preferredCategories').lean(),
      Subscription.find({ followerId: userId }).select('channelId').lean().catch(() => []),
      WatchHistory.find({ userId })
        .sort({ watchedAt: -1 })
        .limit(30)
        .populate('videoId', 'tags categoryId')
        .lean()
        .catch(() => []),
      Reaction.find({ userId, targetType: 'video' })
        .select('targetId type')
        .lean()
        .catch(() => []),
    ]);

    if (user?.preferredCategories?.length) {
      preferredCategories = new Set(user.preferredCategories.map((id) => String(id)));
    }

    for (const sub of subs) {
      if (sub.channelId) subscribedChannelIds.add(String(sub.channelId));
    }

    for (const item of history) {
      if (item.videoId?._id) watchedVideoIds.add(String(item.videoId._id));
      if (Array.isArray(item.videoId?.tags)) {
        item.videoId.tags.forEach((tag) => watchedTags.add(String(tag).toLowerCase()));
      }
    }

    for (const reaction of videoReactions) {
      if (!reaction.targetId) continue;
      if (reaction.type === 'like') likedVideoIds.add(String(reaction.targetId));
      if (reaction.type === 'dislike') dislikedVideoIds.add(String(reaction.targetId));
    }
  }

  const hasPersonalization =
    preferredCategories.size > 0 ||
    subscribedChannelIds.size > 0 ||
    watchedTags.size > 0 ||
    likedVideoIds.size > 0;

  const scored = validVideos.map((video) => {
    const vidStr = String(video._id);
    const catStr = video.categoryId?._id ? String(video.categoryId._id) : String(video.categoryId || '');
    const chanStr = video.channelId?._id ? String(video.channelId._id) : String(video.channelId || '');

    const catSim = preferredCategories.has(catStr) ? 1 : 0;

    const videoTags = Array.isArray(video.tags) ? video.tags.map((t) => String(t).toLowerCase()) : [];
    const overlapCount = videoTags.filter((t) => watchedTags.has(t)).length;
    const tagOverlap = videoTags.length > 0 ? Math.min(1, overlapCount / Math.min(3, videoTags.length)) : 0;

    const popularity = computePopularityScore(video);
    const recency = computeRecencyScore(video.createdAt);

    const isSubscribed = subscribedChannelIds.has(chanStr);
    const subscriptionBoost = isSubscribed ? Math.min(1, FOLLOWER_WEIGHT / 100) : 0;
    const likeBoost = likedVideoIds.has(vidStr) ? 0.1 : 0;

    let score = hasPersonalization
      ? 0.35 * catSim + 0.3 * tagOverlap + 0.2 * popularity + 0.15 * recency + subscriptionBoost + likeBoost
      : 0.55 * popularity + 0.3 * recency + 0.15 * catSim;

    if (dislikedVideoIds.has(vidStr)) {
      score *= 0.2;
    }

    const alreadyWatched = watchedVideoIds.has(vidStr);
    const finalScore = alreadyWatched ? score * 0.65 : score;

    return {
      score: finalScore,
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
          createdAt: video.createdAt,
        },
      },
    };
  });

  scored.sort((a, b) => b.score - a.score);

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