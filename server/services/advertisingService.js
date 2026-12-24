import mongoose from 'mongoose';
import BusinessProfile from '../models/Advertising/BusinessProfile.js';
import Campaign from '../models/Advertising/Campaign.js';
import AdEvent from '../models/Advertising/AdEvent.js';
import User from '../models/Core/User.js';

const EVENT_COSTS = {
  impression: 0.5, // ש"ח לחשיפה
  click: 2.0       // ש"ח להקלקה
};

function createAppError(message, statusCode) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

// 1. הקמת פרופיל עסקי ועדכון המשתמש ב-transaction
export async function createBusinessProfile(
  userId,
  { companyName, businessIdNumber, contactEmail }
) {
  const session = await mongoose.startSession();
  try {
    let profile;

    await session.withTransaction(async () => {
      const existing = await BusinessProfile.findOne({ ownerId: userId }).session(session);
      if (existing) {
        throw createAppError('למשתמש כבר קיים פרופיל עסקי', 409);
      }

      const [created] = await BusinessProfile.create(
        [{ ownerId: userId, companyName, businessIdNumber, contactEmail }],
        { session }
      );
      profile = created;

      const updatedUser = await User.findByIdAndUpdate(
        userId,
        { hasBusinessProfile: true },
        { session, new: true }
      );
      if (!updatedUser) {
        throw createAppError('משתמש לא נמצא', 404);
      }
    });

    return profile;
  } catch (err) {
    if (err?.code === 11000) {
      throw createAppError('פרופיל עסקי עם פרטים אלה כבר קיים במערכת', 409);
    }
    throw err;
  } finally {
    await session.endSession();
  }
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

  if (startDate && endDate) {
    const start = new Date(startDate);
    const end = new Date(endDate);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
      throw createAppError('תאריך ההתחלה או הסיום אינו תקין', 400);
    }
    if (end <= start) {
      throw createAppError('תאריך הסיום חייב להיות מאוחר מתאריך ההתחלה', 400);
    }
  }

  // אם בסכמה businessId מפנה ל-BusinessProfile, החלף ל-businessProfile._id
  return Campaign.create({
    businessId: userId,
    name,
    creative,
    targetCategories,
    budgetTotal,
    startDate,
    endDate,
    status: 'pending'
  });
}

// 3. שליפת הקמפיינים של המשתמש (כולל חישוב CTR כמספר אחיד)
export async function getMyCampaigns(userId) {
  // אם בסכמה businessId מפנה ל-BusinessProfile, שלוף קודם את הפרופיל וסנן לפי _id שלו
  const campaigns = await Campaign.find({ businessId: userId })
    .sort({ createdAt: -1 })
    .lean();

  return campaigns.map((c) => ({
    ...c,
    ctr: c.impressionsCount > 0
      ? Number(((c.clicksCount / c.impressionsCount) * 100).toFixed(2))
      : 0
  }));
}

// 4. תיעוד אירוע פרסומת (חשיפה / הקלקה) וחיוב אטומי
export async function trackAdEvent(campaignId, eventType, userId = null) {
  if (!mongoose.isValidObjectId(campaignId)) {
    throw createAppError('מזהה קמפיין לא תקין', 400);
  }

  if (!Object.prototype.hasOwnProperty.call(EVENT_COSTS, eventType)) {
    throw createAppError('eventType חייב להיות impression או click', 400);
  }

  const cost = EVENT_COSTS[eventType];
  const now = new Date();
  const session = await mongoose.startSession();
  let updatedCampaign;

  try {
    await session.withTransaction(async () => {
      updatedCampaign = await Campaign.findOneAndUpdate(
        {
          _id: campaignId,
          status: 'active',
          startDate: { $lte: now },
          endDate: { $gte: now },
          $expr: {
            $lte: [{ $add: [{ $ifNull: ['$spent', 0] }, cost] }, '$budgetTotal']
          }
        },
        {
          $inc: {
            spent: cost,
            impressionsCount: eventType === 'impression' ? 1 : 0,
            clicksCount: eventType === 'click' ? 1 : 0
          }
        },
        { new: true, session }
      );

      if (!updatedCampaign) {
        return;
      }

      if (updatedCampaign.spent >= updatedCampaign.budgetTotal) {
        updatedCampaign = (await Campaign.findOneAndUpdate(
          {
            _id: campaignId,
            status: 'active',
            spent: { $gte: updatedCampaign.budgetTotal }
          },
          { $set: { status: 'ended' } },
          { new: true, session }
        )) || updatedCampaign;
      }

      await AdEvent.create(
        [{ campaignId, userId, eventType, cost }],
        { session }
      );
    });
  } finally {
    await session.endSession();
  }

  if (!updatedCampaign) {
    throw createAppError(
      'הקמפיין לא נמצא, אינו פעיל, מחוץ לטווח התאריכים או שאזל לו התקציב',
      409
    );
  }

  return updatedCampaign;
}