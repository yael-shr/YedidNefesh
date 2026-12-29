import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import mongoose from 'mongoose';
import { notFound, errorHandler } from './middleware/errorMiddleware.js';
import channelRoutes from './routes/channelRoutes.js';
import videoRoutes from './routes/videoRoutes.js';
import authRoutes from './routes/authRoutes.js';
import userRoutes from './routes/userRoutes.js';
import reactionRoutes from './routes/reactionRoutes.js';
import subscriptionRoutes from './routes/subscriptionRoutes.js';
import categoryRoutes from './routes/categoryRoutes.js';
import commentRoutes from './routes/commentRoutes.js';
import feedRoutes from './routes/feedRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import shareRoutes from './routes/shareRoutes.js';
import { videoForumRouter, forumPostsRouter } from './routes/forumRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import adminAnalyticsRoutes from './routes/adminAnalyticsRoutes.js';
import advertiserRoutes from './routes/advertiserRoutes.js';
import { requestContext } from './middleware/requestContext.js';
import reportRoutes from './routes/reportRoutes.js';

dotenv.config();
const app = express();
app.disable('x-powered-by');
app.use(requestContext);
app.use(helmet());

const allowedOrigins = process.env.CLIENT_URL
  ? process.env.CLIENT_URL.split(',').map((o) => o.trim()).filter(Boolean)
  : ['http://localhost:5173'];

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  })
);
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());

app.get('/api/v1/health', (req, res) => {
  res.status(200).json({
    success: true,
    data: {
      status: 'ok',
      message: 'YedidNefesh API v1 is running',
      requestId: req.requestId,
    },
  });
});

app.get('/api/v1/ready', (req, res) => {
  const databaseReady = mongoose.connection.readyState === 1;
  res.status(databaseReady ? 200 : 503).json({
    success: databaseReady,
    data: {
      status: databaseReady ? 'ready' : 'not_ready',
      database: databaseReady ? 'connected' : 'disconnected',
      requestId: req.requestId,
    },
  });
});


app.use('/api/v1/reports', reportRoutes);
app.use('/api/v1/categories', categoryRoutes);
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/users', userRoutes);
app.use('/api/v1/channels', channelRoutes);
app.use('/api/v1/videos', videoRoutes);
app.use('/api/v1/videos/:videoId/comments', commentRoutes);
app.use('/api/v1/videos/:id/forums', videoForumRouter);
app.use('/api/v1/forums', forumPostsRouter);
app.use('/api/v1/reactions', reactionRoutes);
app.use('/api/v1/subscriptions', subscriptionRoutes);
app.use('/api/v1/feed', feedRoutes);
app.use('/api/v1/notifications', notificationRoutes);
app.use('/api/v1/share', shareRoutes);
app.use('/api/v1/admin', adminRoutes);
app.use('/api/v1/admin/analytics', adminAnalyticsRoutes);
app.use('/api/v1', advertiserRoutes)
// 🔴 טיפול בשגיאות (חייב להישאר בסוף!)
app.use(notFound);
app.use(errorHandler);

export default app;