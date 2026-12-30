import * as userService from '../services/userService.js';
import { sendSuccess } from '../utils/responseEnvelope.js';

export const searchMentionUsers = async (req, res, next) => {
  try {
    const users = await userService.searchMentionUsers({
      search: req.query.search,
      limit: req.query.limit,
    });
    return sendSuccess(res, { users }, 200);
  } catch (error) {
    next(error);
  }
};

export const getMe = async (req, res, next) => {
  try {
    const user = await userService.getUserProfile(req.user._id);

    // 💡 המרת המשתמש לאובייקט והצמדת הדגלים מ-req.user (שהגיעו מה-protect middleware)
    const userObj = typeof user.toObject === 'function' ? user.toObject() : { ...user };
    userObj.hasChannel = req.user.hasChannel ?? false;
    userObj.hasBusinessProfile = req.user.hasBusinessProfile ?? false;

    return sendSuccess(res, { user: userObj }, 200);
  } catch (error) {
    next(error);
  }
};

export const updateMe = async (req, res, next) => {
  try {
    const updatedUser = await userService.updateUserProfile(req.user._id, req.body);

    // 💡 הצמדת הדגלים המעודכנים מ-req.user לתשובה כדי למנוע את היעלמותם ב-Frontend
    const userObj = typeof updatedUser.toObject === 'function' ? updatedUser.toObject() : { ...updatedUser };
    userObj.hasChannel = req.user.hasChannel ?? false;
    userObj.hasBusinessProfile = req.user.hasBusinessProfile ?? false;

    return sendSuccess(res, { user: userObj }, 200);
  } catch (error) {
    next(error);
  }
};

export const getMyFavorites = async (req, res, next) => {
  try {
    const favorites = await userService.getFavorites(req.user._id);
    return sendSuccess(res, { favorites }, 200);
  } catch (error) {
    next(error);
  }
};

export const addFavorite = async (req, res, next) => {
  try {
    const result = await userService.addFavorite(req.user._id, req.params.videoId);
    return sendSuccess(res, result, 200);
  } catch (error) {
    next(error);
  }
};

export const removeFavorite = async (req, res, next) => {
  try {
    const result = await userService.removeFavorite(req.user._id, req.params.videoId);
    return sendSuccess(res, result, 200);
  } catch (error) {
    next(error);
  }
};