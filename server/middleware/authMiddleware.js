import jwt from 'jsonwebtoken';
import User from '../models/Core/User.js';
import Channel from '../models/Core/Channel.js';
import BusinessProfile from '../models/Advertising/BusinessProfile.js';
import { AppError } from '../utils/responseEnvelope.js';

const attachUserWithFlags = async (decodedUserId) => {
  const user = await User.findOne({ _id: decodedUserId, deletedAt: null }).lean();
  if (!user) {
    throw new AppError('משתמש לא נמצא', 401, 'UNAUTHORIZED');
  }
  if (user.isAccountBlocked) {
    throw new AppError('חשבון זה נחסם על ידי הנהלת האתר', 403, 'FORBIDDEN');
  }

  const [channel, businessProfile] = await Promise.all([
    Channel.findOne({ ownerId: user._id, deletedAt: null, isBlocked: false }).select('_id').lean(),
    BusinessProfile.findOne({ ownerId: user._id }).select('_id isApproved').lean(),
  ]);

  return {
    ...user,
    hasChannel: Boolean(channel),
    channelId: channel?._id || null,
    hasBusinessProfile: Boolean(businessProfile),
  };
};

// חובה להתחבר (מחזיר 401 אם אין טוקן)
export const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AppError('נדרשת התחברות למערכת', 401, 'UNAUTHORIZED');
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
    req.user = await attachUserWithFlags(decoded.userId);
    next();
  } catch (err) {
    next(err);
  }
};

// תמיכה באורחים (Guest = req.user === undefined) עבור פיד וצפיות
export const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      req.user = undefined;
      return next();
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
    req.user = await attachUserWithFlags(decoded.userId);
    next();
  } catch (err) {
    // אם הטוקן פג תוקף נחזיר 401 כדי שה-Axios Interceptor ירענן אותו
    if (err.name === 'TokenExpiredError') {
      return next(err);
    }
    req.user = undefined;
    next();
  }
};

// בדיקת תפקיד מנהל מערכת
export const requireAdmin = (req, res, next) => {
  if (!req.user?.roles?.includes('admin')) {
    return next(new AppError('אין הרשאת מנהל מערכת', 403, 'FORBIDDEN'));
  }
  next();
};

export const requireCreatorOrAdmin = (req, res, next) => {
  if (!req.user?.hasChannel && !req.user?.roles?.includes('admin')) {
    return next(new AppError('רק בעל ערוץ פעיל או מנהל מערכת רשאים לבצע פעולה זו', 403, 'FORBIDDEN'));
  }
  next();
};

export const requireAdvertiser = (req, res, next) => {
  if (!req.user?.hasBusinessProfile) {
    return next(new AppError('נדרש פרופיל עסקי פעיל כדי לנהל קמפיינים', 403, 'FORBIDDEN'));
  }
  next();
};