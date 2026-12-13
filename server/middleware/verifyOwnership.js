import Channel from '../models/Core/Channel.js';
import Video from '../models/Content/Video.js';
import Comment from '../models/Social/Comment.js';
import Campaign from '../models/Advertising/Campaign.js ';
import { AppError } from '../utils/responseEnvelope.js';

const MODELS = {
  Channel,
  Video,
  Comment,
  Campaign,
};

export const verifyOwnership = (modelName, paramKey = 'id') => {
  return async (req, res, next) => {
    try {
      if (!req.user) {
        return next(new AppError('נדרשת התחברות למערכת', 401, 'UNAUTHORIZED'));
      }

      // מעקף מנהל מערכת (Admin Override) לפי חוזה הסנכרון
      if (req.user.roles?.includes('admin')) {
        return next();
      }

      const Model = MODELS[modelName];
      const resourceId = req.params[paramKey];
      const userId = req.user._id.toString();

      let query = Model.findById(resourceId);
      if (modelName === 'Video') {
        query = query.populate('channelId', 'ownerId');
      }

      const resource = await query;
      if (!resource || resource.deletedAt) {
        return next(new AppError('המשאב המבוקש לא נמצא', 404, 'NOT_FOUND'));
      }

      let isOwner = false;
      if (modelName === 'Channel') {
        isOwner = resource.ownerId?.toString() === userId;
      } else if (modelName === 'Video') {
        isOwner = resource.channelId?.ownerId?.toString() === userId;
      } else if (modelName === 'Comment') {
        isOwner = resource.authorId?.toString() === userId;
      } else if (modelName === 'Campaign') {
        isOwner = resource.businessId?.toString() === userId;
      }

      if (!isOwner) {
        return next(new AppError('אין לך הרשאה לבצע פעולה זו על משאב זה', 403, 'FORBIDDEN'));
      }

      req.resource = resource;
      next();
    } catch (err) {
      next(err);
    }
  };
};