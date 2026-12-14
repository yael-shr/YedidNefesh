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
    const data = await channelService.getChannelById(req.params.id);
    return sendSuccess(res, data, 200);
  } catch (error) {
    next(error);
  }
};