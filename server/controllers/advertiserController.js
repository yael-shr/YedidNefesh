import * as advertisingService from '../services/advertisingService.js';
import { rankPreRollCampaigns } from '../services/adMatcherService.js';

function handleControllerError(err, res, next) {
  if (err.statusCode) {
    return res.status(err.statusCode).json({
      success: false,
      error: { message: err.message },
    });
  }
  return next(err);
}

// 1. הקמת פרופיל עסקי
export async function createBusinessProfile(req, res, next) {
  try {
    const { companyName, businessIdNumber, contactEmail } = req.body ?? {};
    const profile = await advertisingService.createBusinessProfile(req.user._id, {
      companyName,
      businessIdNumber,
      contactEmail,
    });

    return res.status(201).json({ success: true, data: profile });
  } catch (err) {
    return handleControllerError(err, res, next);
  }
}

// 2. יצירת קמפיין חדש (בסטטוס pending)
export async function createCampaign(req, res, next) {
  try {
    const { name, creative, targetCategories, budgetTotal, startDate, endDate } =
      req.body ?? {};
    const campaign = await advertisingService.createCampaign(req.user._id, {
      name,
      creative,
      targetCategories,
      budgetTotal,
      startDate,
      endDate,
    });

    return res.status(201).json({ success: true, data: campaign });
  } catch (err) {
    return handleControllerError(err, res, next);
  }
}

// 3. שליפת הקמפיינים שלי (כולל חישוב CTR)
export async function getMyCampaigns(req, res, next) {
  try {
    const campaigns = await advertisingService.getMyCampaigns(req.user._id);

    return res.status(200).json({ success: true, data: campaigns });
  } catch (err) {
    return handleControllerError(err, res, next);
  }
}

// 4. תיעוד אירוע פרסומת (חשיפה / הקלקה) וחיוב אטומי
export async function trackAdEvent(req, res, next) {
  try {
    const { id } = req.params;
    const { eventType } = req.body ?? {};

    const result = await advertisingService.trackAdEvent(
      id,
      eventType,
      req.user?._id || null
    );

    return res.status(200).json({ success: true, data: result });
  } catch (err) {
    return handleControllerError(err, res, next);
  }
}

// 5. שליפת מודעות Pre-roll ובאנר מלווה (כולל התאמת AI, גיוון מפרסמים ומכסת אורחים)
export async function getPreRollAds(req, res, next) {
  try {
    const { videoId, videoCategoryId, limit, excludeIds: rawExcludeIds } = req.query ?? {};
    const excludeIds =
      typeof rawExcludeIds === 'string'
        ? rawExcludeIds.split(',').map((s) => s.trim()).filter(Boolean)
        : [];

    const ads = await advertisingService.getPreRollAds({
      userId: req.user?._id || null,
      videoId: videoId || null,
      videoCategoryId: videoCategoryId || null,
      limit,
      excludeIds,
      aiRanker: (ctx) =>
        rankPreRollCampaigns({
          ...ctx,
          userId: req.user?._id || null,
        }),
    });

    return res.status(200).json({ success: true, data: ads });
  } catch (err) {
    return handleControllerError(err, res, next);
  }
}

// 6. עריכת קמפיין — מחזיר אותו ל-pending לאישור מנהל מחדש
export async function updateCampaignHandler(req, res, next) {
  try {
    const updated = await advertisingService.updateCampaign(
      req.user._id,
      req.params.id,
      req.body ?? {}
    );
    return res.status(200).json({ success: true, data: updated });
  } catch (err) {
    return handleControllerError(err, res, next);
  }
}

// 7. מחיקת קמפיין
export async function deleteCampaignHandler(req, res, next) {
  try {
    const result = await advertisingService.deleteCampaign(
      req.user._id,
      req.params.id
    );
    return res.status(200).json({ success: true, data: result });
  } catch (err) {
    return handleControllerError(err, res, next);
  }
}