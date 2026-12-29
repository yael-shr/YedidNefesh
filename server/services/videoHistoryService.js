import mongoose from 'mongoose';
import WatchHistory from '../models/Social/WatchHistory.js';
import { AppError } from '../utils/responseEnvelope.js';

export const getWatchHistory = async (userId) => {
  const entries = await WatchHistory.find({ userId })
    .sort({ watchedAt: -1 })
    .populate({
      path: 'videoId',
      match: { deletedAt: null },
      populate: [
        { path: 'channelId', select: 'name' },
        { path: 'categoryId', select: 'name' },
      ],
    })
    .lean();

  return entries
    .filter((entry) => Boolean(entry.videoId))
    .map((entry) => ({
      _id: entry._id,
      watchedAt: entry.watchedAt,
      stoppedAtSec: entry.stoppedAtSec,
      video: entry.videoId,
    }));
};

export const removeFromHistory = async (userId, videoId) => {
  if (!mongoose.Types.ObjectId.isValid(videoId)) {
    throw new AppError('מזהה סרטון לא תקין', 400, 'VALIDATION_ERROR');
  }

  const deletedRecord = await WatchHistory.findOneAndDelete({
    userId,
    videoId,
  });
  if (!deletedRecord) {
    throw new AppError(
      'הרשומה לא נמצאה בהיסטוריית הצפייה',
      404,
      'NOT_FOUND'
    );
  }

  return { message: 'הסרטון הוסר מההיסטוריה בהצלחה' };
};

export const clearWatchHistory = async (userId) => {
  const result = await WatchHistory.deleteMany({ userId });
  return {
    message: 'היסטוריית הצפייה נוקתה בהצלחה',
    deletedCount: result.deletedCount,
  };
};

export const removeMultipleFromHistory = async (userId, videoIds) => {
  if (!Array.isArray(videoIds) || videoIds.length === 0) {
    throw new AppError(
      'יש לספק רשימת מזהי סרטונים למחיקה',
      400,
      'VALIDATION_ERROR'
    );
  }

  const validIds = videoIds.filter((id) =>
    mongoose.Types.ObjectId.isValid(id)
  );
  if (validIds.length === 0) {
    throw new AppError(
      'לא סופקו מזהי סרטונים תקינים',
      400,
      'VALIDATION_ERROR'
    );
  }

  const result = await WatchHistory.deleteMany({
    userId,
    videoId: { $in: validIds },
  });

  return {
    message: 'הסרטונים הנבחרים הוסרו מההיסטוריה בהצלחה',
    deletedCount: result.deletedCount,
  };
};
