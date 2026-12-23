import User from '../models/Core/User.js';
import Channel from '../models/Core/Channel.js';
import Video from '../models/Content/Video.js';
import VideoView from '../models/Content/VideoView.js';
import VideoDailyStat from '../models/Content/VideoDailyStat.js';
import Campaign from '../models/Advertising/Campaign.js';

function buildDateBuckets(days) {
  const buckets = new Map();
  const now = new Date();
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - (days - 1));

  for (let i = 0; i < days; i += 1) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    const key = d.toISOString().slice(0, 10);
    buckets.set(key, {
      date: key,
      signups: 0,
      views: 0,
    });
  }

  return { buckets, start };
}

function getStartDateKey(days) {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - (days - 1));
  return start.toISOString().slice(0, 10);
}

// GET /api/v1/admin/analytics/trends?days=30
export async function getTrendsAnalytics(req, res, next) {
  try {
    const days = Math.min(Math.max(Number(req.query.days) || 30, 1), 365);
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
        {
          $match: {
            createdAt: { $gte: start },
            deletedAt: null,
          },
        },
        {
          $group: {
            _id: {
              $dateToString: { format: '%Y-%m-%d', date: '$createdAt' },
            },
            count: { $sum: 1 },
          },
        },
      ]),
      VideoDailyStat.aggregate([
        {
          $match: {
            date: { $gte: startDateKey },
          },
        },
        {
          $group: {
            _id: '$date',
            count: { $sum: '$views' },
          },
        },
      ]),
      VideoView.aggregate([
        {
          $match: {
            createdAt: { $gte: start },
          },
        },
        {
          $group: {
            _id: {
              $dateToString: { format: '%Y-%m-%d', date: '$createdAt' },
            },
            count: { $sum: 1 },
          },
        },
      ]),
      VideoDailyStat.aggregate([
        {
          $match: {
            date: { $gte: startDateKey },
          },
        },
        {
          $group: {
            _id: null,
            periodViews: { $sum: '$views' },
          },
        },
      ]),
      Video.aggregate([
        {
          $match: {
            deletedAt: null,
          },
        },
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

    const data = Array.from(buckets.values());
    const periodVideoViews = periodViewsAgg[0]?.periodViews ?? 0;
    const totalVideoViews = totalVideosViewsAgg[0]?.totalViews ?? 0;

    res.json({
      success: true,
      data,
      meta: {
        days,
        viewsSource,
        periodVideoViews,
        totalVideoViews,
      },
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/v1/admin/analytics/categories?days=30
export async function getCategoryDistribution(req, res, next) {
  try {
    const days = Math.min(Math.max(Number(req.query.days) || 30, 1), 365);
    const startDateKey = getStartDateKey(days);

    const dailyRows = await VideoDailyStat.aggregate([
      {
        $match: {
          date: { $gte: startDateKey },
        },
      },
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
        $lookup: {
          from: 'categories',
          localField: '_id',
          foreignField: '_id',
          as: 'category',
        },
      },
      {
        $unwind: {
          path: '$category',
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $project: {
          _id: 0,
          categoryId: '$_id',
          name: { $ifNull: ['$category.name', 'ללא קטגוריה'] },
          videosCount: { $size: '$videosSet' },
          views: 1,
          value: '$views',
        },
      },
      { $sort: { views: -1, videosCount: -1 } },
    ]);

    const hasDailyViews = dailyRows.some((r) => Number(r.views) > 0);
    if (hasDailyViews) {
      return res.json({
        success: true,
        data: dailyRows,
        meta: { days, source: 'dailyStats' },
      });
    }

    const rows = await Video.aggregate([
      {
        $match: {
          deletedAt: null,
          categoryId: { $ne: null },
        },
      },
      {
        $group: {
          _id: '$categoryId',
          videosCount: { $sum: 1 },
          views: { $sum: { $ifNull: ['$viewsCount', 0] } },
        },
      },
      {
        $lookup: {
          from: 'categories',
          localField: '_id',
          foreignField: '_id',
          as: 'category',
        },
      },
      {
        $unwind: {
          path: '$category',
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $project: {
          _id: 0,
          categoryId: '$_id',
          name: { $ifNull: ['$category.name', 'ללא קטגוריה'] },
          videosCount: 1,
          views: 1,
          value: '$views',
        },
      },
      { $sort: { views: -1, videosCount: -1 } },
    ]);

    return res.json({
      success: true,
      data: rows,
      meta: { days, source: 'videosTotalFallback' },
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/v1/admin/analytics/top-channels?limit=5
export async function getTopChannels(req, res, next) {
  try {
    const limit = Math.min(Math.max(Number(req.query.limit) || 5, 1), 20);

    const channels = await Channel.aggregate([
      {
        $match: {
          deletedAt: null,
          isBlocked: { $ne: true },
        },
      },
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

    res.json({ success: true, data: channels });
  } catch (err) {
    next(err);
  }
}

// GET /api/v1/admin/analytics/campaigns
export async function getCampaignsAnalytics(req, res, next) {
  try {
    const limit = Math.min(Math.max(Number(req.query.limit) || 10, 1), 50);
    const days = Math.min(Math.max(Number(req.query.days) || 30, 1), 365);

    const periodStart = new Date();
    periodStart.setHours(0, 0, 0, 0);
    periodStart.setDate(periodStart.getDate() - (days - 1));

    const includeEmpty = req.query.includeEmpty === 'true';

    const matchStage = {
      status: { $in: ['approved', 'active'] },
      ...(includeEmpty
        ? {}
        : {
            $or: [
              { impressionsCount: { $gt: 0 } },
              { clicksCount: { $gt: 0 } },
              { updatedAt: { $gte: periodStart } },
            ],
          }),
    };

    const campaigns = await Campaign.aggregate([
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

    res.json({ success: true, data: campaigns });
  } catch (err) {
    next(err);
  }
}