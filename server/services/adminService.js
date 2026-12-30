import mongoose from 'mongoose';
import User from '../models/Core/User.js';
import Channel from '../models/Core/Channel.js';
import { AppError } from '../utils/responseEnvelope.js';
import AuditLog from '../models/Advertising/AuditLog.js';
import Campaign from '../models/Advertising/Campaign.js';
import Report from '../models/Advertising/Report.js';
import Video from '../models/Content/Video.js';     // התאימי לנתיב אצלך

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// כללי אכיפה מרכזיים
export const MODERATION_RULES = {
  DEFAULT_BLOCK_REASON: 'הפרת כללי התוכן והקהילה',
  MAX_VIOLATIONS_BEFORE_REVIEW: 3,
};

export const updateUserBlockStatus = async (
  targetUserId,
  adminId,
  { isAccountBlocked, blockReasonDetails = '' }
) => {
  if (!mongoose.Types.ObjectId.isValid(targetUserId)) {
    throw new AppError('מזהה משתמש אינו תקין', 400, 'VALIDATION_ERROR');
  }

  if (typeof isAccountBlocked !== 'boolean') {
    throw new AppError('חובה להעביר ערך בוליאני בשדה isAccountBlocked', 400, 'VALIDATION_ERROR');
  }

  if (String(targetUserId) === String(adminId)) {
    throw new AppError('מנהל מערכת אינו יכול לחסום את חשבונו שלו', 400, 'BAD_REQUEST');
  }

  const updateFields = isAccountBlocked
    ? {
        isAccountBlocked: true,
        blockedBy: adminId,
        blockReasonDetails:
          blockReasonDetails?.trim() || MODERATION_RULES.DEFAULT_BLOCK_REASON,
        blockedTimestamp: new Date(),
      }
    : {
        isAccountBlocked: false,
        blockedBy: null,
        blockReasonDetails: null,
        blockedTimestamp: null,
      };

  const user = await User.findOneAndUpdate(
    { _id: targetUserId, deletedAt: null },
    { $set: updateFields },
    { new: true }
  ).select('-passwordHash -resetPasswordToken -resetPasswordExpires');

  if (!user) {
    throw new AppError('המשתמש המבוקש לא נמצא', 404, 'NOT_FOUND');
  }

  // אם למשתמש יש ערוץ, נסנכרן גם את סטטוס החסימה של הערוץ (אופציונלי אך מומלץ)
  if (isAccountBlocked) {
    await Channel.updateMany(
      { ownerId: user._id, deletedAt: null },
      {
        $set: {
          isBlocked: true,
          blockedReason: updateFields.blockReasonDetails,
        },
      }
    );
  }

 await AuditLog.create({
  actorId: adminId,
  action: isAccountBlocked ? 'USER_BLOCKED' : 'USER_UNBLOCKED',
  targetType: 'User',
  targetId: user._id,
  details: {
    isAccountBlocked,
    reason: updateFields.blockReasonDetails || null,
  },
});

  return user;
};

export const listUsersForAdmin = async ({ email = '', search = '', page = 1, limit = 8 } = {}) => {
  const filter = { deletedAt: null };

  if (email?.trim()) {
    filter.email = { $regex: escapeRegex(email.trim()), $options: 'i' };
  } else if (search?.trim()) {
    const regex = { $regex: escapeRegex(search.trim()), $options: 'i' };
    filter.$or = [{ email: regex }, { username: regex }, { displayName: regex }];
  }

  const pageNum = Math.max(Number(page) || 1, 1);
  const limitNum = Math.min(Math.max(Number(limit) || 8, 1), 100);
  const skip = (pageNum - 1) * limitNum;

  const [users, total] = await Promise.all([
    User.find(filter)
      .select('-passwordHash -resetPasswordToken -resetPasswordExpires')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
    User.countDocuments(filter),
  ]);

  return {
    users,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum),
    },
  };
};

// שליפת קמפיינים (ברירת מחדל: pending)
export const listCampaignsForAdmin = async ({ status = 'pending' } = {}) => {
  const filter = {};
  if (status && status !== 'all') {
    filter.status = status;
  }

  const campaigns = await Campaign.find(filter)
    .sort({ createdAt: -1 })
    .lean();

  return campaigns;
};

// אישור או דחיית קמפיין + תיעוד ב-AuditLog
export const reviewCampaign = async (campaignId, adminId, { status, rejectionReason = '', reason = '' }) => {
  if (!mongoose.Types.ObjectId.isValid(campaignId)) {
    throw new AppError('מזהה קמפיין אינו תקין', 400, 'VALIDATION_ERROR');
  }

  if (!['approved', 'rejected'].includes(status)) {
    throw new AppError('סטטוס חייב להיות approved או rejected', 400, 'VALIDATION_ERROR');
  }

  const finalReason = (rejectionReason || reason || '').trim();

  const updateFields = {
    status,
    ...(status === 'approved' ? { rejectionReason: null } : {}),
    ...(status === 'rejected' && finalReason ? { rejectionReason: finalReason } : {}),
  };

  const campaign = await Campaign.findByIdAndUpdate(
    campaignId,
    { $set: updateFields },
    { new: true }
  );

  if (!campaign) {
    throw new AppError('הקמפיין המבוקש לא נמצא', 404, 'NOT_FOUND');
  }

  await AuditLog.create({
    actorId: adminId,
    action: status === 'approved' ? 'CAMPAIGN_APPROVED' : 'CAMPAIGN_REJECTED',
    targetType: 'Campaign',
    targetId: campaign._id,
    details: {
      status,
      reason: status === 'rejected' ? finalReason || null : null,
    },
  });

  return campaign;
};

// שליפת דיווחים (ברירת מחדל: pending)
export const listReportsForAdmin = async ({ status = 'pending' } = {}) => {
  const filter = {};
  if (status && status !== 'all') {
    filter.status = status;
  }

  const reports = await Report.find(filter)
    .sort({ createdAt: -1 })
    .lean();

  return reports;
};


export const resolveReport = async (reportId, action, adminUserId) => {
  const report = await Report.findById(reportId);
  if (!report) {
    throw new AppError('הדיווח לא נמצא', 404);
  }

  report.status = action; // 'actioned' | 'dismissed'
  report.handledBy = adminUserId; // אופציונלי - טוב למעקב
  await report.save();

  // אם המנהל החליט לנקוט פעולה - הסתרה/חסימה אוטומטית לפי סוג היעד
  if (action === 'actioned') {
    if (report.targetType === 'video') {
      await Video.findByIdAndUpdate(report.targetId, {
        status: 'hidden',
      });
    } else if (report.targetType === 'channel') {
      await Channel.findByIdAndUpdate(report.targetId, {
        isBlocked: true,
        blockedReason: report.reason || 'חסימה בעקבות דיווח משתמש',
      });
    }
  }

  return report;
};

// שליפת כל הערוצים למנהל (כולל חסומים)
export const listChannelsForAdmin = async ({ search = '', page = 1, limit = 8 } = {}) => {
  const filter = { deletedAt: null };
  if (search?.trim()) {
    const regex = { $regex: search.trim(), $options: 'i' };
    filter.$or = [{ name: regex }, { description: regex }];
  }

  const pageNum = Math.max(Number(page) || 1, 1);
  const limitNum = Math.min(Math.max(Number(limit) || 8, 1), 50);
  const skip = (pageNum - 1) * limitNum;

  const [channels, total] = await Promise.all([
    Channel.find(filter)
    .select('name description followersCount totalViews isBlocked blockedReason createdAt')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limitNum)
    .lean(),
    Channel.countDocuments(filter),
  ]);

  return {
    channels,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum),
    },
  };
};

// חסימה / שחרור ערוץ + תיעוד ב-AuditLog
export const updateChannelBlockStatus = async (channelId, adminId, { isBlocked, blockedReason = '' }) => {
  if (!mongoose.Types.ObjectId.isValid(channelId)) {
    throw new AppError('מזהה ערוץ אינו תקין', 400, 'VALIDATION_ERROR');
  }

  if (typeof isBlocked !== 'boolean') {
    throw new AppError('השדה isBlocked חייב להיות true או false', 400, 'VALIDATION_ERROR');
  }

  const updateFields = {
    isBlocked,
    blockedReason: isBlocked ? (blockedReason?.trim() || 'חסימת ערוץ יזומה ע"י מנהל המערכת') : null,
  };

  const channel = await Channel.findOneAndUpdate(
    { _id: channelId, deletedAt: null },
    { $set: updateFields },
    { new: true }
  );

  if (!channel) {
    throw new AppError('הערוץ המבוקש לא נמצא', 404, 'NOT_FOUND');
  }

  await AuditLog.create({
    actorId: adminId,
    action: isBlocked ? 'CHANNEL_BLOCKED' : 'CHANNEL_UNBLOCKED',
    targetType: 'Channel',
    targetId: channel._id,
    details: {
      isBlocked,
      blockedReason: updateFields.blockedReason,
    },
  });

  return channel;
};