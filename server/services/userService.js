import User from '../models/Core/User.js';
import Channel from '../models/Core/Channel.js';
import { AppError } from '../utils/responseEnvelope.js';
import Category from '../models/Core/Category.js'; 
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