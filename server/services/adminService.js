import mongoose from 'mongoose';
import User from '../models/Core/User.js';
import Channel from '../models/Core/Channel.js';
import { AppError } from '../utils/responseEnvelope.js';
import AuditLog from '../models/Advertising/AuditLog.js';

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
  ).select('-passwordHash');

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