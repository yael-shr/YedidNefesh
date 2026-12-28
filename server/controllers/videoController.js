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

export const listVideos = async (req, res, next) => {
  try {
    const videos = await videoService.listVideos(req.query);
    return sendSuccess(res, { videos }, 200);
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

export const recordVideoView = async (req, res, next) => {
  try {
    const result = await videoService.recordVideoView(req.params.id, {
      user: req.user || null,
      ip: req.ip,
      userAgent: req.get('user-agent') || '',
      stoppedAtSec: req.body?.stoppedAtSec,
    });
    return sendSuccess(res, result, 200);
  } catch (err) {
    next(err);
  }
};

export const getWatchHistory = async (req, res, next) => {
  try {
    const history = await videoService.getWatchHistory(req.user._id);
    return sendSuccess(res, { history }, 200);
  } catch (err) {
    next(err);
  }
};

// 💡 פונקציות מ-dev (ניהול היסטוריה)
export const removeFromHistory = async (req, res, next) => {
  try {
    const result = await videoService.removeFromHistory(
      req.user._id,
      req.params.videoId
    );
    return sendSuccess(res, result, 200);
  } catch (err) {
    next(err);
  }
};

export const clearWatchHistory = async (req, res, next) => {
  try {
    const videoIds = req.body?.videoIds;
    if (Array.isArray(videoIds) && videoIds.length > 0) {
      const result = await videoService.removeMultipleFromHistory(req.user._id, videoIds);
      return sendSuccess(res, result, 200);
    }
    const result = await videoService.clearWatchHistory(req.user._id);
    return sendSuccess(res, result, 200);
  } catch (err) {
    next(err);
  }
};

// 💡 פונקציה מ-feature/related-videos-sidebar (סרטונים מומלצים)
export const getRelatedVideos = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { limit } = req.query;
    const videos = await videoService.getRelatedVideos(id, limit);
    return sendSuccess(res, { videos }, 200);
  } catch (err) {
    next(err);
  }
};
export const getShortsVideos = async (req, res, next) => {
  try {
    const { limit } = req.query;
    const videos = await videoService.getShortsVideos({ limit });
    return sendSuccess(res, { videos }, 200);
  } catch (err) {
    next(err);
  }
};