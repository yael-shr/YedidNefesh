import mongoose from 'mongoose';
import BusinessProfile from '../models/Advertising/BusinessProfile.js';
import Campaign from '../models/Advertising/Campaign.js';
import AdEvent from '../models/Advertising/AdEvent.js';
import User from '../models/Core/User.js';

export const EVENT_COSTS = Object.freeze({
  impression: 0.05, // ש"ח לחשיפה (תואם ל-Campaign.js)
  click: 1.5,       // ש"ח להקלקה (תואם ל-Campaign.js)
});

const ELIGIBLE_STATUSES = ['approved', 'active'];
const DAILY_IMPRESSION_CAP = 3;
const AI_TIMEOUT_MS = 3000;

function createAppError(message, statusCode) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

function getStartOfToday() {
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  return now;
}

function normalizeEndDate(rawEndDate) {
  const end = new Date(rawEndDate);
  // אם התקבל תאריך YYYY-MM-DD מהטופס, מאפשרים הרצה עד סוף אותו יום
  if (typeof rawEndDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(rawEndDate.trim())) {
    end.setUTCHours(23, 59, 59, 999);
  }
  return end;
}

function withCtr(campaign) {
  const impressions = Number(campaign.impressionsCount || 0);
  const clicks = Number(campaign.clicksCount || 0);
  return {
    ...campaign,
    ctr: impressions > 0 ? Number(((clicks / impressions) * 100).toFixed(2)) : 0,
  };
}

// 1. הקמת פרופיל עסקי ועדכון המשתמש
export async function createBusinessProfile(
  userId,
  { companyName, businessIdNumber, contactEmail }
) {
  const existing = await BusinessProfile.findOne({ ownerId: userId }).lean();
  if (existing) {
    throw createAppError('למשתמש כבר קיים פרופיל עסקי', 409);
  }

  let profile;
  try {
    profile = await BusinessProfile.create({
      ownerId: userId,
      companyName,
      businessIdNumber,
      contactEmail,
    });
  } catch (err) {
    if (err?.code === 11000) {
      throw createAppError('פרופיל עסקי עם פרטים אלה כבר קיים במערכת', 409);
    }
    throw err;
  }

  try {
    const updatedUser = await User.findByIdAndUpdate(
      userId,
      { $set: { hasBusinessProfile: true } },
      { new: true }
    );
    if (!updatedUser) {
      await BusinessProfile.deleteOne({ _id: profile._id });
      throw createAppError('משתמש לא נמצא', 404);
    }
  } catch (err) {
    await BusinessProfile.deleteOne({ _id: profile._id });
    throw err;
  }

  return profile;
}

// 2. יצירת קמפיין חדש (בסטטוס pending)
export async function createCampaign(
  userId,
  { name, creative, targetCategories, budgetTotal, startDate, endDate }
) {
  const businessProfile = await BusinessProfile.findOne({ ownerId: userId }).lean();
  if (!businessProfile) {
    throw createAppError('נדרש פרופיל עסקי לפני יצירת קמפיין', 403);
  }

  if (typeof budgetTotal !== 'number' || !Number.isFinite(budgetTotal) || budgetTotal <= 0) {
    throw createAppError('budgetTotal חייב להיות מספר חיובי', 400);
  }

  if (!startDate || !endDate) {
    throw createAppError('חובה לציין תאריך התחלה ותאריך סיום', 400);
  }

  const start = new Date(startDate);
  const end = normalizeEndDate(endDate);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    throw createAppError('תאריך ההתחלה או הסיום אינו תקין', 400);
  }
  if (end < start) {
    throw createAppError('תאריך הסיום חייב להיות מאוחר או שווה לתאריך ההתחלה', 400);
  }

  const cleanCreative = {
    title: String(creative?.title || '').trim(),
    description: String(creative?.description || '').trim(),
    youtubeUrl: String(creative?.youtubeUrl || '').trim(),
    targetUrl: String(creative?.targetUrl || '').trim(),
  };

  if (!cleanCreative.title || !cleanCreative.targetUrl) {
    throw createAppError('חובה להזין כותרת מודעה וקישור יעד', 400);
  }

  const validCategories = Array.isArray(targetCategories)
    ? [...new Set(targetCategories.filter((id) => mongoose.isValidObjectId(id)).map(String))]
    : [];

  const created = await Campaign.create({
    businessId: userId,
    name: String(name || '').trim(),
    creative: cleanCreative,
    targetCategories: validCategories,
    budgetTotal,
    costPerImpression: EVENT_COSTS.impression,
    costPerClick: EVENT_COSTS.click,
    startDate: start,
    endDate: end,
    status: 'pending',
  });

  return withCtr(created.toObject());
}

// 3. שליפת הקמפיינים של המשתמש (כולל חישוב CTR כמספר אחיד)
export async function getMyCampaigns(userId) {
  const campaigns = await Campaign.find({ businessId: userId })
    .populate('targetCategories', 'name')
    .sort({ createdAt: -1 })
    .lean();

  return campaigns.map(withCtr);
}

// 4. תיעוד אירוע פרסומת (חשיפה / הקלקה), Frequency Cap וחיוב אטומי
export async function trackAdEvent(campaignId, eventType, userId = null) {
  if (!mongoose.isValidObjectId(campaignId)) {
    throw createAppError('מזהה קמפיין לא תקין', 400);
  }

  if (!Object.prototype.hasOwnProperty.call(EVENT_COSTS, eventType)) {
    throw createAppError('eventType חייב להיות impression או click', 400);
  }

  const cost = EVENT_COSTS[eventType];
  const counterField = eventType === 'impression' ? 'impressionsCount' : 'clicksCount';

  // Frequency Cap: עד 3 חשיפות ביום למשתמש מחובר עבור אותו קמפיין
  if (eventType === 'impression' && userId && mongoose.isValidObjectId(userId)) {
    const impressionsToday = await AdEvent.countDocuments({
      campaignId,
      userId,
      eventType: 'impression',
      createdAt: { $gte: getStartOfToday() },
    });
    if (impressionsToday >= DAILY_IMPRESSION_CAP) {
      return { tracked: false, reason: 'frequency_cap' };
    }
  }

  const now = new Date();
  const updatedCampaign = await Campaign.findOneAndUpdate(
    {
      _id: campaignId,
      status: { $in: ELIGIBLE_STATUSES },
      startDate: { $lte: now },
      endDate: { $gte: now },
      $expr: {
        $lte: [
          { $round: [{ $add: [{ $ifNull: ['$spent', 0] }, cost] }, 2] },
          '$budgetTotal',
        ],
      },
    },
    {
      $inc: {
        spent: cost,
        [counterField]: 1,
      },
    },
    { new: true }
  );

  if (!updatedCampaign) {
    const exists = await Campaign.exists({ _id: campaignId });
    if (!exists) {
      throw createAppError('הקמפיין לא נמצא', 404);
    }

    // אם התקציב שנותר כבר לא מכסה אפילו חשיפה אחת — מעבירים ל-ended
    await Campaign.findOneAndUpdate(
      {
        _id: campaignId,
        status: { $in: ELIGIBLE_STATUSES },
        $expr: {
          $lt: [
            { $round: [{ $subtract: ['$budgetTotal', { $ifNull: ['$spent', 0] }] }, 2] },
            EVENT_COSTS.impression,
          ],
        },
      },
      { $set: { status: 'ended' } }
    );

    throw createAppError(
      'הקמפיין אינו פעיל, מחוץ לטווח התאריכים או שאזל לו התקציב',
      409
    );
  }

  let adEvent;
  try {
    adEvent = await AdEvent.create({
      campaignId,
      userId: userId || null,
      eventType,
      cost,
    });
  } catch (err) {
    // החזרה לאחור במקרה של כשל בשמירת התיעוד
    await Campaign.updateOne(
      { _id: campaignId },
      { $inc: { spent: -cost, [counterField]: -1 } }
    );
    throw err;
  }

  const spentRounded = Number((updatedCampaign.spent || 0).toFixed(2));
  const remainingBudget = Number((updatedCampaign.budgetTotal - spentRounded).toFixed(2));
  let finalStatus = updatedCampaign.status;

  if (remainingBudget < EVENT_COSTS.impression) {
    await Campaign.updateOne(
      { _id: campaignId, status: { $in: ELIGIBLE_STATUSES } },
      { $set: { status: 'ended' } }
    );
    finalStatus = 'ended';
  }

  return {
    tracked: true,
    eventId: adEvent._id,
    cost,
    spent: spentRounded,
    remainingBudget,
    status: finalStatus,
  };
}

function rankCandidatesDeterministically(candidates, videoCategoryId) {
  const categoryKey =
    videoCategoryId && mongoose.isValidObjectId(videoCategoryId)
      ? String(videoCategoryId)
      : null;

  return [...candidates].sort((a, b) => {
    const aMatch =
      categoryKey && a.targetCategories?.some((id) => String(id) === categoryKey) ? 1 : 0;
    const bMatch =
      categoryKey && b.targetCategories?.some((id) => String(id) === categoryKey) ? 1 : 0;
    if (bMatch !== aMatch) return bMatch - aMatch;

    // עדיפות לקמפיין שניצל פחות אחוז מהתקציב שלו
    const aRatio = a.budgetTotal > 0 ? (a.spent || 0) / a.budgetTotal : 1;
    const bRatio = b.budgetTotal > 0 ? (b.spent || 0) / b.budgetTotal : 1;
    if (aRatio !== bRatio) return aRatio - bRatio;

    return new Date(b.createdAt) - new Date(a.createdAt);
  });
}

// 5. שליפת עד `limit` מודעות Pre-roll זכאיות (עם Cap יומי ו-hook עתידי ל-AI)
export async function getPreRollAds({
  userId = null,
  videoCategoryId = null,
  videoId = null,
  limit = 2,
  aiRanker = null,
} = {}) {
  const safeLimit = Math.max(1, Math.min(Number(limit) || 2, 2));
  const now = new Date();
  let cappedCampaignIds = [];

  if (userId && mongoose.isValidObjectId(userId)) {
    const cappedAgg = await AdEvent.aggregate([
      {
        $match: {
          userId: new mongoose.Types.ObjectId(String(userId)),
          eventType: 'impression',
          createdAt: { $gte: getStartOfToday() },
        },
      },
      { $group: { _id: '$campaignId', count: { $sum: 1 } } },
      { $match: { count: { $gte: DAILY_IMPRESSION_CAP } } },
    ]);
    cappedCampaignIds = cappedAgg.map((doc) => doc._id);
  }

  const baseFilter = {
    status: { $in: ELIGIBLE_STATUSES },
    startDate: { $lte: now },
    endDate: { $gte: now },
    $expr: {
      $lte: [
        { $round: [{ $add: [{ $ifNull: ['$spent', 0] }, EVENT_COSTS.impression] }, 2] },
        '$budgetTotal',
      ],
    },
    ...(cappedCampaignIds.length > 0 && { _id: { $nin: cappedCampaignIds } }),
    // אם תרצי להציג ב-Pre-roll רק מודעות עם סרטון YouTube (בלי כרטיס טקסט), הסירי את ההערה:
    // 'creative.youtubeUrl': { $ne: '' },
  };

  const candidates = await Campaign.find(baseFilter)
    .select('name creative targetCategories budgetTotal spent createdAt')
    .lean();

  if (candidates.length === 0) return [];

  let ordered = rankCandidatesDeterministically(candidates, videoCategoryId);

  // הכנה לחיבור adMatcherService בהמשך (Timeout של 3000ms ו-Fallback אוטומטי)
  if (typeof aiRanker === 'function' && ordered.length > 1) {
    let timeoutId;
    try {
      const timeoutPromise = new Promise((_, reject) => {
        timeoutId = setTimeout(() => reject(new Error('AI timeout')), AI_TIMEOUT_MS);
      });
      const rankedIds = await Promise.race([
        aiRanker({
          candidates: ordered.slice(0, 10),
          videoCategoryId,
          videoId,
          limit: safeLimit,
        }),
        timeoutPromise,
      ]);

      if (Array.isArray(rankedIds) && rankedIds.length > 0) {
        const byId = new Map(ordered.map((c) => [String(c._id), c]));
        const aiOrdered = rankedIds.map((id) => byId.get(String(id))).filter(Boolean);
        const remaining = ordered.filter((c) => !rankedIds.includes(String(c._id)));
        ordered = [...aiOrdered, ...remaining];
      }
    } catch {
      // Fallback שקט לדירוג הדטרמיניסטי
    } finally {
      clearTimeout(timeoutId);
    }
  }

  return ordered.slice(0, safeLimit).map((c) => ({
    _id: c._id,
    name: c.name,
    creative: c.creative,
    targetCategories: c.targetCategories,
  }));
}