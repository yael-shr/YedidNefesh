import mongoose from 'mongoose';
import Channel from '../models/Core/Channel.js';
import Video from '../models/Content/Video.js';
import { AppError } from '../utils/responseEnvelope.js';
import '../models/Core/Category.js';

export const createChannel = async (ownerId, { name, description, avatarUrl, bannerUrl }) => {
  if (!name || name.trim().length < 3) {
    throw new AppError('שם הערוץ חייב להכיל לפחות 3 תווים', 400, 'VALIDATION_ERROR');
  }

  const existingUserChannel = await Channel.findOne({ ownerId, deletedAt: null }).lean();
  if (existingUserChannel) {
    throw new AppError('למשתמש זה כבר קיים ערוץ פעיל במערכת', 409, 'CONFLICT');
  }

  const channel = await Channel.create({
    ownerId,
    name: name.trim(),
    description: description?.trim() || '',
    avatarUrl: avatarUrl?.trim() || '',
    bannerUrl: bannerUrl?.trim() || '',
  });

  return channel;
};

export const getChannelById = async (channelId) => {
  if (!mongoose.Types.ObjectId.isValid(channelId)) {
    throw new AppError('מזהה ערוץ אינו תקין', 400, 'VALIDATION_ERROR');
  }

  const channel = await Channel.findOne({
    _id: channelId,
    deletedAt: null,
    isBlocked: false,
  })
    .populate('ownerId', 'username displayName avatarUrl')
    .lean();

  if (!channel) {
    throw new AppError('הערוץ המבוקש לא נמצא', 404, 'NOT_FOUND');
  }

  const videos = await Video.find({
    channelId: channel._id,
    status: 'published',
    deletedAt: null,
  })
    .populate('categoryId', 'name slug')
    .sort({ createdAt: -1 })
    .lean();

  return { channel, videos };
};

export const updateChannel = async (channelId, updateData) => {
  if (!mongoose.Types.ObjectId.isValid(channelId)) {
    throw new AppError('מזהה ערוץ לא תקין', 400, 'VALIDATION_ERROR');
  }

  // סינון שדות מותרים בלבד (מניעת שינוי ownerId או followersCount)
  const allowedFields = {};
  if (updateData.name !== undefined) allowedFields.name = updateData.name.trim();
  if (updateData.description !== undefined) allowedFields.description = updateData.description.trim();
  if (updateData.avatarUrl !== undefined) allowedFields.avatarUrl = updateData.avatarUrl.trim();
  if (updateData.bannerUrl !== undefined) allowedFields.bannerUrl = updateData.bannerUrl.trim();

  try {
    const updatedChannel = await Channel.findOneAndUpdate(
      { _id: channelId, deletedAt: null },
      { $set: allowedFields },
      { new: true, runValidators: true }
    ).populate('ownerId', 'displayName username avatarUrl');

    if (!updatedChannel) {
      throw new AppError('הערוץ המבוקש לא נמצא', 404, 'NOT_FOUND');
    }

    return updatedChannel;
  } catch (err) {
    if (err.code === 11000) {
      throw new AppError('שם ערוץ זה כבר תפוס, בחרי שם אחר', 409, 'CONFLICT');
    }
    throw err;
  }
};