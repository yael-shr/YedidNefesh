import mongoose from 'mongoose';
import User from '../models/Core/User.js';
import Channel from '../models/Core/Channel.js';
import Video from '../models/Content/Video.js';
import Favorite from '../models/Social/Favorite.js';
import { AppError } from '../utils/responseEnvelope.js';
import Category from '../models/Core/Category.js';

const validateVideoId = (videoId) => {
  if (!mongoose.Types.ObjectId.isValid(videoId)) {
    throw new AppError('מזהה סרטון לא תקין', 400, 'VALIDATION_ERROR');
  }
  return videoId;
};

const getAvailableVideoId = async (videoId) => {
  validateVideoId(videoId);
  const video = await Video.findOne({
    _id: videoId,
    deletedAt: null,
    status: 'published',
  })
    .select('_id')
    .lean();

  if (!video) {
    throw new AppError('הסרטון לא נמצא או אינו זמין', 404, 'NOT_FOUND');
  }

  return video._id;
};

export const searchMentionUsers = async ({ search = '', limit = 8 } = {}) => {
  const trimmed = typeof search === 'string' ? search.trim() : '';
  const safeLimit = Math.min(Math.max(Number(limit) || 20, 1), 50);
  const filter = {
    deletedAt: null,
    isAccountBlocked: { $ne: true },
  };

  if (trimmed) {
    const escaped = trimmed.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    filter.$or = [
      { username: regex },
      { displayName: regex },
    ];
  }

  return User.find(filter)
    .select('_id username displayName avatarUrl')
    .sort({ displayName: 1, username: 1 })
    .limit(safeLimit)
    .lean();
};

export const getFavorites = async (userId) => {
  const favorites = await Favorite.find({ userId })
    .sort({ createdAt: -1 })
    .populate({
      path: 'videoId',
      match: { deletedAt: null, status: 'published' },
      populate: [
        { path: 'channelId', select: 'name avatarUrl' },
        { path: 'categoryId', select: 'name slug' },
      ],
    })
    .lean();

  return favorites
    .filter((favorite) => Boolean(favorite.videoId))
    .map((favorite) => ({
      _id: favorite._id,
      savedAt: favorite.createdAt,
      video: favorite.videoId,
    }));
};

export const addFavorite = async (userId, videoId) => {
  const availableVideoId = await getAvailableVideoId(videoId);

  try {
    await Favorite.create({ userId, videoId: availableVideoId });
  } catch (err) {
    if (err?.code !== 11000) {
      throw err;
    }
  }

  return { isFavorite: true };
};

export const removeFavorite = async (userId, videoId) => {
  const validVideoId = validateVideoId(videoId);
  const videoExists = await Video.exists({ _id: validVideoId });
  if (!videoExists) {
    throw new AppError('הסרטון לא נמצא', 404, 'NOT_FOUND');
  }

  await Favorite.deleteOne({ userId, videoId: validVideoId });
  return { isFavorite: false };
};

export const getUserProfile = async (userId) => {
  const user = await User.findById(userId)
    .populate('preferredCategories', 'name slug iconName');

  if (!user) {
    throw new AppError('המשתמש לא נמצא', 404, 'NOT_FOUND');
  }

  const hasChannel = await Channel.exists({ ownerId: user._id, deletedAt: null });

  return {
    _id: user._id,
    username: user.username,
    email: user.email,
    displayName: user.displayName,
    avatarUrl: user.avatarUrl,
    bio: user.bio,
    roles: user.roles,
    hasChannel: Boolean(hasChannel),
    channelId: hasChannel ? (await Channel.findOne({ ownerId: user._id, deletedAt: null }).select('_id').lean())._id : null,
    hasBusinessProfile: user.hasBusinessProfile,
    preferredCategories: user.preferredCategories,
    createdAt: user.createdAt
  };
};

export const updateUserProfile = async (userId, { displayName, avatarUrl, bio, preferredCategories }) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new AppError('המשתמש לא נמצא', 404, 'NOT_FOUND');
  }

  if (displayName) user.displayName = displayName;
  if (avatarUrl !== undefined) user.avatarUrl = avatarUrl;
  if (bio !== undefined) user.bio = bio;
  if (preferredCategories) user.preferredCategories = preferredCategories;

  await user.save();

  const updatedUser = await User.findById(user._id)
    .populate('preferredCategories', 'name slug iconName');

  const hasChannel = await Channel.exists({ ownerId: user._id, deletedAt: null });

  return {
    _id: updatedUser._id,
    username: updatedUser.username,
    email: updatedUser.email,
    displayName: updatedUser.displayName,
    avatarUrl: updatedUser.avatarUrl,
    bio: updatedUser.bio,
    roles: updatedUser.roles,
    hasChannel: Boolean(hasChannel),
    hasBusinessProfile: updatedUser.hasBusinessProfile,
    preferredCategories: updatedUser.preferredCategories
  };
};