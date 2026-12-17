import * as forumService from '../services/forumService.js';
import { sendSuccess } from '../utils/responseEnvelope.js';

export const getVideoForums = async (req, res, next) => {
  try {
    const topics = await forumService.getTopicsByVideoId(req.params.id);
    return sendSuccess(res, { topics }, 200);
  } catch (err) {
    next(err);
  }
};

export const createVideoForumTopic = async (req, res, next) => {
  try {
    const topic = await forumService.createTopic({
      videoId: req.params.id,
      user: req.user,
      title: req.body.title,
      description: req.body.description,
      opensAt: req.body.opensAt,
      closesAt: req.body.closesAt,
    });
    return sendSuccess(res, { topic }, 201);
  } catch (err) {
    next(err);
  }
};

export const createForumPost = async (req, res, next) => {
  try {
    const authorId = req.user?._id || req.user?.id;
    const post = await forumService.createPost({
      topicId: req.params.topicId,
      authorId,
      content: req.body.content,
    });
    return sendSuccess(res, { post }, 201);
  } catch (err) {
    next(err);
  }
};