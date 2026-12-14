import * as userService from '../services/userService.js';
import { sendSuccess } from '../utils/responseEnvelope.js';

export const getMe = async (req, res, next) => {
  try {
    const user = await userService.getUserProfile(req.user._id);
    return sendSuccess(res, { user }, 200);
  } catch (error) {
    next(error);
  }
};

export const updateMe = async (req, res, next) => {
  try {
    const user = await userService.updateUserProfile(req.user._id, req.body);
    return sendSuccess(res, { user }, 200);
  } catch (error) {
    next(error);
  }
};