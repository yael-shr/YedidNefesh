import * as adminAnalyticsService from '../services/adminAnalyticsService.js';

export async function getTrendsAnalytics(req, res, next) {
  try {
    const result = await adminAnalyticsService.getTrendsAnalytics({
      days: req.query.days,
    });

    return res.json({ success: true, ...result });
  } catch (err) {
    return next(err);
  }
}

export async function getCategoryDistribution(req, res, next) {
  try {
    const result = await adminAnalyticsService.getCategoryDistribution({
      days: req.query.days,
    });

    return res.json({ success: true, ...result });
  } catch (err) {
    return next(err);
  }
}

export async function getTopChannels(req, res, next) {
  try {
    const result = await adminAnalyticsService.getTopChannels({
      limit: req.query.limit,
    });

    return res.json({ success: true, data: result });
  } catch (err) {
    return next(err);
  }
}

export async function getCampaignsAnalytics(req, res, next) {
  try {
    const result = await adminAnalyticsService.getCampaignsAnalytics({
      limit: req.query.limit,
      days: req.query.days,
      includeEmpty: req.query.includeEmpty,
    });

    return res.json({ success: true, data: result });
  } catch (err) {
    return next(err);
  }
}
