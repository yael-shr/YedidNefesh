import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { notFound, errorHandler } from './middleware/errorMiddleware.js';
import channelRoutes from './routes/channelRoutes.js';
import videoRoutes from './routes/videoRoutes.js';
import authRoutes from './routes/authRoutes.js';
import userRoutes from './routes/userRoutes.js';
import reactionRoutes from './routes/reactionRoutes.js';
import subscriptionRoutes from './routes/subscriptionRoutes.js';
import categoryRoutes from './routes/categoryRoutes.js';



const app = express();

app.use(
  cors({
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    credentials: true,
  })
);
app.use(express.json());
app.use(cookieParser());

app.get('/api/v1/health', (req, res) => {
  res.status(200).json({
    success: true,
    data: { status: 'ok', message: 'YedidNefesh API v1 is running' },
  });
});

app.use('/api/v1/categories', categoryRoutes);
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/users', userRoutes);
app.use('/api/v1/channels', channelRoutes);
// רישום נתיבים עתידיים לפי docs/API_SPEC.md:
// app.use('/api/v1/auth', authRoutes);
// app.use('/api/v1/users', userRoutes);
app.use('/api/v1/videos', videoRoutes);
// app.use('/api/v1/feed', feedRoutes);
// app.use('/api/v1/forums', forumRoutes);
// app.use('/api/v1/campaigns', campaignRoutes);
// app.use('/api/v1/admin', adminRoutes);
app.use('/api/v1/reactions', reactionRoutes);
app.use('/api/v1/subscriptions', subscriptionRoutes);
// 🔴 טיפול בשגיאות (חייב להישאר בסוף!)

app.use(notFound);
app.use(errorHandler);

export default app;