import * as channelService from '../services/channelService.js';
import { sendSuccess } from '../utils/responseEnvelope.js';

export const createChannel = async (req, res, next) => {
  try {
    const channel = await channelService.createChannel(req.user._id, req.body);
    return sendSuccess(res, { channel, hasChannel: true }, 201);
  } catch (error) {
    next(error);
  }
};

export const getChannel = async (req, res, next) => {
  try {
    const currentUserId = req.user?._id || req.user?.id || null;
    const data = await channelService.getChannelById(req.params.id, currentUserId);
    return sendSuccess(res, data, 200);
  } catch (error) {
    next(error);
  }
};

export const updateChannel = async (req, res, next) => {
  try {
    const channel = await channelService.updateChannel(req.params.id, req.body);
    return sendSuccess(res, { channel }, 200);
  } catch (err) {
    next(err);
  }
};

export const blockChannelHandler = async (req, res, next) => {
  try {
    const channel = await channelService.toggleChannelBlock(
      req.params.id,
      req.body,
      req.user._id // 👈 הוספת מזהה האדמין
    );
    return sendSuccess(res, { channel }, 200);
  } catch (err) {
    next(err);
  }
};