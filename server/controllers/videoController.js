import * as videoService from '../services/videoService.js';
import { sendSuccess } from '../utils/responseEnvelope.js';

export const createVideo = async (req, res, next) => {
  try {
    const video = await videoService.createVideo(req.user, req.body);
    return sendSuccess(res, { video }, 201);
  } catch (err) {
    next(err);
  }
};

export const getVideoById = async (req, res, next) => {
  try {
    const video = await videoService.getVideoById(req.params.id);

    if (!video) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'NOT_FOUND',
          message: 'הסרטון לא נמצא',
          details: [],
        },
      });
    }

    return sendSuccess(res, { video }, 200);
  } catch (err) {
    next(err);
  }
};

export const updateVideo = async (req, res, next) => {
  try {
    const video = await videoService.updateVideo(req.params.id, req.body);
    return sendSuccess(res, { video }, 200);
  } catch (err) {
    next(err);
  }
};

export const deleteVideo = async (req, res, next) => {
  try {
    await videoService.deleteVideo(req.params.id, req.user._id);
    return sendSuccess(res, { message: 'הסרטון נמחק בהצלחה' }, 200);
  } catch (err) {
    next(err);
  }
};