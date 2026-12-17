import { Router } from 'express';
import {
  getVideoForums,
  createVideoForumTopic,
  createForumPost,
} from '../controllers/forumController.js';
import { protect } from '../middleware/authMiddleware.js';

export const videoForumRouter = Router({ mergeParams: true });
videoForumRouter.get('/', getVideoForums);
videoForumRouter.post('/', protect, createVideoForumTopic);

export const forumPostsRouter = Router();
forumPostsRouter.post('/:topicId/posts', protect, createForumPost);