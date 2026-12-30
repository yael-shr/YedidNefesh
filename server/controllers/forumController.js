import * as forumService from '../services/forumService.js';
import { sendSuccess } from '../utils/responseEnvelope.js';
import { getIO } from '../socket.js';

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

    const io = getIO();
    if (io) {
      io.to(`video:${String(req.params.id)}`).emit('forum:topic_created', {
        videoId: String(req.params.id),
        topic,
      });
    }

    return sendSuccess(res, { topic }, 201);
  } catch (err) {
    next(err);
  }
};

export const createForumPost = async (req, res, next) => {
  try {
    const authorId = req.user?._id || req.user?.id;
    const { post, videoId } = await forumService.createPost({
      topicId: req.params.topicId,
      authorId,
      content: req.body.content,
    });

    const io = getIO();
    if (io && videoId) {
      io.to(`video:${String(videoId)}`).emit('forum:post_created', {
        videoId: String(videoId),
        topicId: String(req.params.topicId),
        post,
      });
    }

    return sendSuccess(res, { post }, 201);
  } catch (err) {
    next(err);
  }
};