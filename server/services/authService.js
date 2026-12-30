import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { sendEmail } from '../utils/sendEmail.js';
import User from '../models/Core/User.js';
import Channel from '../models/Core/Channel.js';
import { AppError } from '../utils/responseEnvelope.js';

// הנפקת Access Token (15 דקות) - תואם ל-decoded.userId במידלוואר האימות
const generateAccessToken = (userId) => {
  return jwt.sign({ userId }, process.env.JWT_ACCESS_SECRET, { expiresIn: '15m' });
};

// הנפקת Refresh Token (7 ימים)
const generateRefreshToken = (userId) => {
  return jwt.sign({ userId }, process.env.JWT_REFRESH_SECRET, { expiresIn: '7d' });
};

export const registerUser = async ({ username, email, password, displayName, preferredCategories }) => {
  if (!username || !email || !password || !displayName) {
    throw new AppError('נא למלא את כל שדות החובה', 400, 'VALIDATION_ERROR');
  }
  if (typeof password !== 'string' || password.length < 8) {
    throw new AppError('הסיסמה חייבת להכיל לפחות 8 תווים', 400, 'VALIDATION_ERROR');
  }

  // בדיקת כפילות דוא"ל או שם משתמש
  const existingUser = await User.findOne({ 
    $or: [{ email: email.toLowerCase() }, { username }] 
  });
  
  if (existingUser) {
    throw new AppError('כתובת הדוא"ל או שם המשתמש כבר קיימים במערכת', 409, 'CONFLICT');
  }

  // הצפנת סיסמה
  const passwordHash = await bcrypt.hash(password, 12);

  // יצירת המשתמש
  const newUser = await User.create({
    username,
    email: email.toLowerCase(),
    passwordHash,
    displayName,
    preferredCategories: preferredCategories || []
  });

  const accessToken = generateAccessToken(newUser._id);
  const refreshToken = generateRefreshToken(newUser._id);

const userData = {
    _id: newUser._id,
    username: newUser.username,
    email: newUser.email,
    displayName: newUser.displayName,
    avatarUrl: newUser.avatarUrl,
    roles: newUser.roles,
    hasChannel: false,
    channelId: null, 
    hasBusinessProfile: newUser.hasBusinessProfile,
    preferredCategories: newUser.preferredCategories
  };

  return { user: userData, accessToken, refreshToken };
};

export const loginUser = async ({ email, password }) => {
  if (!email || !password) {
    throw new AppError('נא להזין אימייל וסיסמה', 400, 'VALIDATION_ERROR');
  }

  const user = await User.findOne({ email: email.toLowerCase(), deletedAt: null }).select('+passwordHash');
  if (!user) {
    throw new AppError('פרטי ההתחברות שגויים', 401, 'UNAUTHORIZED');
  }

  if (user.isAccountBlocked) {
    throw new AppError(`חשבונך נחסם. סיבה: ${user.blockReasonDetails || 'הפרת כללי הקהילה'}`, 403, 'FORBIDDEN');
  }

  const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
  if (!isPasswordValid) {
    throw new AppError('פרטי ההתחברות שגויים', 401, 'UNAUTHORIZED');
  }

  const accessToken = generateAccessToken(user._id);
  const refreshToken = generateRefreshToken(user._id);

  // חישוב דינמי האם קיים ערוץ פעיל
  const userChannel = await Channel.exists({ ownerId: user._id, deletedAt: null });

const userData = {
    _id: user._id,
    username: user.username,
    email: user.email,
    displayName: user.displayName,
    avatarUrl: user.avatarUrl,
    roles: user.roles,
    hasChannel: Boolean(userChannel),
    channelId: userChannel ? String(userChannel._id) : null, 
    hasBusinessProfile: user.hasBusinessProfile,
    preferredCategories: user.preferredCategories
  };

  return { user: userData, accessToken, refreshToken };
};
export const forgotPassword = async (email) => {
  const user = await User.findOne({
    email: email.toLowerCase().trim(),
    deletedAt: null,
    isAccountBlocked: false,
  });
  if (!user) return;

  const resetToken = crypto.randomBytes(32).toString('hex');
  const hashedToken = crypto.createHash('sha256').update(resetToken).digest('hex');

  user.resetPasswordToken = hashedToken;
  user.resetPasswordExpires = Date.now() + 15 * 60 * 1000; // תוקף ל-15 דקות
  await user.save({ validateBeforeSave: false });

  const baseUrl = (process.env.CLIENT_URL || '').split(',')[0].trim().replace(/\/+$/, '');
  const resetUrl = escapeHtml(`${baseUrl}/reset-password/${resetToken}`);
  const displayName = escapeHtml(user.displayName || user.username);

  await sendEmail({
    to: user.email,
    subject: 'איפוס סיסמה - Yedid Nefesh',
    html: `
      <div dir="rtl" style="font-family: Arial, sans-serif; line-height: 1.6;">
        <h2>בקשה לאיפוס סיסמה</h2>
        <p>היי ${displayName},</p>
        <p>קיבלנו בקשה לאיפוס הסיסמה שלך. לחצי על הכפתור למטה כדי לבחור סיסמה חדשה (הקישור תקף ל-15 דקות):</p>
        <a href="${resetUrl}" style="display:inline-block;padding:10px 20px;background:#0284C7;color:#fff;text-decoration:none;border-radius:8px;font-weight:bold;">
          איפוס סיסמה
        </a>
        <p style="font-size:12px;color:#64748B;margin-top:16px;">אם לא ביקשת לאפס סיסמה, אפשר להתעלם מהמייל הזה.</p>
      </div>
    `,
  });
};

export const resetPassword = async (token, newPassword) => {
  if (typeof newPassword !== 'string' || newPassword.length < 8) {
    throw new AppError('הסיסמה חייבת להכיל לפחות 8 תווים', 400, 'VALIDATION_ERROR');
  }
  const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

  const user = await User.findOne({
    resetPasswordToken: hashedToken,
    resetPasswordExpires: { $gt: Date.now() },
  }).select('+resetPasswordToken +resetPasswordExpires');

  if (!user) {
    const err = new Error('קישור האיפוס לא תקין או שפג תוקפו');
    err.statusCode = 400;
    throw err;
  }

  user.passwordHash = await bcrypt.hash(newPassword, 10);
  user.resetPasswordToken = null;
  user.resetPasswordExpires = null;
  await user.save();
};

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character]);
}

export const refreshUserToken = async (token) => {
  if (!token) {
    throw new AppError('לא נמצא טוקן רענון בעוגייה', 401, 'TOKEN_EXPIRED');
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_REFRESH_SECRET);
    const user = await User.findById(decoded.userId);

    if (!user || user.isAccountBlocked || user.deletedAt) {
      throw new AppError('משתמש לא קיים או חסום', 401, 'UNAUTHORIZED');
    }

    const newAccessToken = generateAccessToken(user._id);
    return { accessToken: newAccessToken };
  } catch (error) {
    throw new AppError('טוקן הרענון פג תוקף או אינו תקין', 401, 'TOKEN_EXPIRED');
  }
 
  
};