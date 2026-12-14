import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { notFound, errorHandler } from './middleware/errorMiddleware.js';
import channelRoutes from './routes/channelRoutes.js';
import authRo;utes from './routes/authRoutes.js';
import userRoutes from './routes/userRoutes.js';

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

// 🟢 נתיבי ה-API הפעילים
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/users', userRoutes);
app.use('/api/v1/channels', channelRoutes);

// 🔴 טיפול בשגיאות (חייב להישאר בסוף!)
app.use(notFound);
app.use(errorHandler);

export default app;