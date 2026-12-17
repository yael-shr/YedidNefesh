import * as commentService from '../services/commentService.js';
import { sendSuccess } from '../utils/responseEnvelope.js';

export const getVideoComments = async (req, res, next) => {
  try {
    const comments = await commentService.getCommentsByVideoId(req.params.videoId);
    return sendSuccess(res, { comments }, 200);
  } catch (err) {
    next(err);
  }
};

export const addVideoComment = async (req, res, next) => {
  try {
    const authorId = req.user?._id || req.user?.id;
    const comment = await commentService.createComment({
      videoId: req.params.videoId,
      authorId,
      text: req.body.text,
      parentCommentId: req.body.parentCommentId || null,
    });
    return sendSuccess(res, { comment }, 201);
  } catch (err) {
    next(err);
  }
};

export const editVideoComment = async (req, res, next) => {
  try {
    const userId = req.user?._id || req.user?.id;
    const comment = await commentService.updateComment({
      videoId: req.params.videoId,
      commentId: req.params.commentId,
      userId,
      text: req.body.text,
    });
    return sendSuccess(res, { comment }, 200);
  } catch (err) {
    next(err);
  }
};

export const deleteVideoComment = async (req, res, next) => {
  try {
    const userId = req.user?._id || req.user?.id;
    const result = await commentService.deleteComment({
      videoId: req.params.videoId,
      commentId: req.params.commentId,
      userId,
    });
    return sendSuccess(res, result, 200);
  } catch (err) {
    next(err);
  }
};