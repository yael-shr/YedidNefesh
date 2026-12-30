import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../.env') });

import mongoose from 'mongoose';
import { logger } from '../utils/logger.js';

import User from '../models/Core/User.js';
import Channel from '../models/Core/Channel.js';
import Category from '../models/Core/Category.js';

import Video from '../models/Content/Video.js';
import VideoView from '../models/Content/VideoView.js';
import VideoDailyStat from '../models/Content/VideoDailyStat.js';

import Notification from '../models/Social/Notification.js';
import Comment from '../models/Social/Comment.js';
import Reaction from '../models/Social/Reaction.js';
import Subscription from '../models/Social/Subscription.js';
import Favorite from '../models/Social/Favorite.js';
import WatchHistory from '../models/Social/WatchHistory.js';
import ForumTopic from '../models/Social/ForumTopic.js';
import ForumPost from '../models/Social/ForumPost.js';

import BusinessProfile from '../models/Advertising/BusinessProfile.js';
import Campaign from '../models/Advertising/Campaign.js';
import AdEvent from '../models/Advertising/AdEvent.js';
import Report from '../models/Advertising/Report.js';
import AuditLog from '../models/Advertising/AuditLog.js';

const models = [
  User,
  Channel,
  Category,
  Video,
  VideoView,
  VideoDailyStat,
  Notification,
  Comment,
  Reaction,
  Subscription,
  Favorite,
  WatchHistory,
  ForumTopic,
  ForumPost,
  BusinessProfile,
  Campaign,
  AdEvent,
  Report,
  AuditLog
];

async function run() {
  if (!process.env.MONGO_URI) {
    throw new Error('Missing MONGO_URI in server/.env');
  }

  await mongoose.connect(process.env.MONGO_URI);
  logger.info('Connected to Atlas DB', { database: mongoose.connection.name });

  for (const Model of models) {
    await Model.createCollection();
    await Model.syncIndexes();
    const indexes = await Model.listIndexes();
    logger.info(`${Model.collection.name} indexes synced`, {
      indexes: indexes.map((index) => index.name),
    });
  }

  await mongoose.disconnect();
  logger.info('Done syncing all schemas and indexes');
}

run().catch(async (err) => {
  logger.error('Index sync failed', { message: err.message });
  await mongoose.disconnect();
  process.exit(1);
});