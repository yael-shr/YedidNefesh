import mongoose from 'mongoose';
import User from '../models/Core/User.js';
import Channel from '../models/Core/Channel.js';
import Video from '../models/Content/Video.js';
import VideoView from '../models/Content/VideoView.js';
import VideoDailyStat from '../models/Content/VideoDailyStat.js';
import Campaign from '../models/Advertising/Campaign.js';

const parseBoundedNumber = (value, fallback, min, max) => {
  const parsed = Number(value) || fallback;
  return Math.min(Math.max(parsed, min), max);
};

const buildDateBuckets = (days) => {
  const buckets = new Map();
  const now = new Date();
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - (days - 1));

  for (let i = 0; i < days; i += 1) {
    const date = new Date(start);
    date.setDate(start.getDate() + i);
    const key = date.toISOString().slice(0, 10);
    buckets.set(key, { date: key, signups: 0, views: 0 });
  }

  return { buckets, start };
};

const getStartDateKey = (days) => {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - (days - 1));
  return start.toISOString().slice(0, 10);
};

export const getTrendsAnalytics = async ({ days: rawDays } = {}) => {
  const days = parseBoundedNumber(rawDays, 30, 1, 365);
  const { buckets, start } = buildDateBuckets(days);
  const startDateKey = start.toISOString().slice(0, 10);

  const [
    signupsAgg,
    dailyStatsAgg,
    recentViewsAgg,
    periodViewsAgg,
    totalVideosViewsAgg,
  ] = await Promise.all([
    User.aggregate([
      { $match: { createdAt: { $gte: start }, deletedAt: null } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          count: { $sum: 1 },
        },
      },
    ]),
    VideoDailyStat.aggregate([
      { $match: { date: { $gte: startDateKey } } },
      { $group: { _id: '$date', count: { $sum: '$views' } } },
    ]),
    VideoView.aggregate([
      { $match: { createdAt: { $gte: start } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          count: { $sum: 1 },
        },
      },
    ]),
    VideoDailyStat.aggregate([
      { $match: { date: { $gte: startDateKey } } },
      { $group: { _id: null, periodViews: { $sum: '$views' } } },
    ]),
    Video.aggregate([
      { $match: { deletedAt: null } },
      {
        $group: {
          _id: null,
          totalViews: { $sum: { $ifNull: ['$viewsCount', 0] } },
        },
      },
    ]),
  ]);

  for (const row of signupsAgg) {
    if (buckets.has(row._id)) {
      buckets.get(row._id).signups = row.count;
    }
  }

  let viewsSource = 'videosTotalFallback';

  if (dailyStatsAgg.length > 0) {
    viewsSource = 'dailyStats';
    for (const row of dailyStatsAgg) {
      if (buckets.has(row._id)) {
        buckets.get(row._id).views = row.count;
      }
    }
  } else if (recentViewsAgg.length > 0) {
    viewsSource = 'videoViews';
    for (const row of recentViewsAgg) {
      if (buckets.has(row._id)) {
        buckets.get(row._id).views = row.count;
      }
    }
  }

  return {
    data: Array.from(buckets.values()),
    meta: {
      days,
      viewsSource,
      periodVideoViews: periodViewsAgg[0]?.periodViews ?? 0,
      totalVideoViews: totalVideosViewsAgg[0]?.totalViews ?? 0,
    },
  };
};

export const getCategoryDistribution = async ({ days: rawDays } = {}) => {
  const days = parseBoundedNumber(rawDays, 30, 1, 365);
  const startDateKey = getStartDateKey(days);

  const [categories, videoCountsAgg, dailyRows, fallbackRows] = await Promise.all([
    mongoose.connection
      .collection('categories')
      .find({ deletedAt: { $in: [null, undefined] } })
      .project({ _id: 1, name: 1 })
      .toArray(),
    Video.aggregate([
      { $match: { deletedAt: null, categoryId: { $ne: null } } },
      {
        $group: {
          _id: '$categoryId',
          videosCount: { $sum: 1 },
        },
      },
    ]),
    VideoDailyStat.aggregate([
      { $match: { date: { $gte: startDateKey } } },
      {
        $lookup: {
          from: 'videos',
          localField: 'videoId',
          foreignField: '_id',
          as: 'video',
        },
      },
      { $unwind: '$video' },
      {
        $match: {
          'video.deletedAt': null,
          'video.categoryId': { $ne: null },
        },
      },
      {
        $group: {
          _id: '$video.categoryId',
          videosSet: { $addToSet: '$video._id' },
          views: { $sum: '$views' },
        },
      },
      {
        $project: {
          _id: 0,
          categoryId: '$_id',
          videosCount: { $size: '$videosSet' },
          views: 1,
        },
      },
    ]),
    Video.aggregate([
      { $match: { deletedAt: null, categoryId: { $ne: null } } },
      {
        $group: {
          _id: '$categoryId',
          videosCount: { $sum: 1 },
          views: { $sum: { $ifNull: ['$viewsCount', 0] } },
        },
      },
      {
        $project: {
          _id: 0,
          categoryId: '$_id',
          videosCount: 1,
          views: 1,
        },
      },
    ]),
  ]);

  const videoCountsById = new Map(
    videoCountsAgg.map((row) => [String(row._id), row.videosCount])
  );
  const hasDailyViews = dailyRows.some((row) => Number(row.views) > 0);
  const sourceRows = hasDailyViews ? dailyRows : fallbackRows;
  const sourceLabel = hasDailyViews ? 'dailyStats' : 'videosTotalFallback';
  const byId = new Map();

  for (const category of categories) {
    const id = String(category._id);
    byId.set(id, {
      categoryId: category._id,
      name: category.name || 'ללא קטגוריה',
      videosCount: videoCountsById.get(id) ?? 0,
      views: 0,
      value: 0,
    });
  }

  for (const row of sourceRows) {
    const id = String(row.categoryId);
    const existing = byId.get(id);
    const views = Number(row.views) || 0;

    if (existing) {
      existing.views = views;
      existing.value = views;
      if (typeof row.videosCount === 'number' && row.videosCount > 0) {
        existing.videosCount = row.videosCount;
      }
    } else {
      byId.set(id, {
        categoryId: row.categoryId,
        name: 'ללא קטגוריה',
        videosCount: row.videosCount ?? 0,
        views,
        value: views,
      });
    }
  }

  const data = Array.from(byId.values()).sort(
    (a, b) => b.views - a.views || b.videosCount - a.videosCount
  );

  return { data, meta: { days, source: sourceLabel } };
};

export const getTopChannels = async ({ limit: rawLimit } = {}) => {
  const limit = parseBoundedNumber(rawLimit, 5, 1, 20);

  return Channel.aggregate([
    { $match: { deletedAt: null, isBlocked: { $ne: true } } },
    {
      $lookup: {
        from: 'videos',
        let: { channelId: '$_id' },
        pipeline: [
          {
            $match: {
              $expr: { $eq: ['$channelId', '$$channelId'] },
              deletedAt: null,
            },
          },
          {
            $group: {
              _id: null,
              videosViews: { $sum: { $ifNull: ['$viewsCount', 0] } },
              videosCount: { $sum: 1 },
            },
          },
        ],
        as: 'videoStats',
      },
    },
    {
      $addFields: {
        videosViews: {
          $ifNull: [{ $arrayElemAt: ['$videoStats.videosViews', 0] }, 0],
        },
        videosCount: {
          $ifNull: [{ $arrayElemAt: ['$videoStats.videosCount', 0] }, 0],
        },
        channelViews: { $ifNull: ['$totalViews', 0] },
        followers: { $ifNull: ['$followersCount', 0] },
      },
    },
    {
      $addFields: {
        effectiveViews: {
          $cond: [
            { $gt: ['$videosViews', 0] },
            '$videosViews',
            '$channelViews',
          ],
        },
      },
    },
    { $sort: { effectiveViews: -1, followers: -1 } },
    { $limit: limit },
    {
      $project: {
        _id: 0,
        id: '$_id',
        name: 1,
        totalViews: '$effectiveViews',
        followersCount: '$followers',
        videosCount: 1,
        score: '$effectiveViews',
      },
    },
  ]);
};

export const getCampaignsAnalytics = async ({
  limit: rawLimit,
  days: rawDays,
  includeEmpty,
} = {}) => {
  const limit = parseBoundedNumber(rawLimit, 10, 1, 50);
  const days = parseBoundedNumber(rawDays, 30, 1, 365);
  const periodStart = new Date();
  periodStart.setHours(0, 0, 0, 0);
  periodStart.setDate(periodStart.getDate() - (days - 1));

  const matchStage = {
    status: { $in: ['approved', 'active'] },
    ...(includeEmpty === 'true'
      ? {}
      : {
          $or: [
            { impressionsCount: { $gt: 0 } },
            { clicksCount: { $gt: 0 } },
            { updatedAt: { $gte: periodStart } },
          ],
        }),
  };

  return Campaign.aggregate([
    { $match: matchStage },
    {
      $project: {
        _id: 0,
        id: '$_id',
        name: 1,
        status: 1,
        impressions: { $ifNull: ['$impressionsCount', 0] },
        clicks: { $ifNull: ['$clicksCount', 0] },
        spent: { $ifNull: ['$spent', 0] },
        budgetTotal: { $ifNull: ['$budgetTotal', 0] },
        ctr: {
          $cond: [
            { $gt: [{ $ifNull: ['$impressionsCount', 0] }, 0] },
            {
              $round: [
                {
                  $multiply: [
                    {
                      $divide: [
                        { $ifNull: ['$clicksCount', 0] },
                        { $ifNull: ['$impressionsCount', 0] },
                      ],
                    },
                    100,
                  ],
                },
                2,
              ],
            },
            0,
          ],
        },
      },
    },
    { $sort: { impressions: -1, clicks: -1 } },
    { $limit: limit },
  ]);
};
