import http from 'http';
import dotenv from 'dotenv';
import app from './app.js';
import connectDB from './config/db.js';
import { initSocket } from './socket.js';
import { recheckStaleVideos } from './services/videoService.js';
import { validateEnvironment } from './config/env.js';
import { logger } from './utils/logger.js';

dotenv.config();
validateEnvironment();

const PORT = process.env.PORT || 5000;
const httpServer = http.createServer(app);

const allowedOrigins = process.env.CLIENT_URL
  ? process.env.CLIENT_URL.split(',').map((origin) => origin.trim()).filter(Boolean)
  : [];

initSocket(httpServer, allowedOrigins);

connectDB()
  .then(() => {
    httpServer.listen(PORT, () => {
      logger.info(`Server running on port ${PORT}`);
    });
  })
  .catch((err) => {
    logger.error('Failed to start server', { message: err.message });
    process.exit(1);
  });

// הפעלת בדיקת זמינות YouTube oEmbed אוטומטית כל 6 שעות
const SIX_HOURS_MS = 6 * 60 * 60 * 1000;
setInterval(() => {
  recheckStaleVideos(20).catch((err) => {
    logger.error('שגיאה בסריקה האוטומטית של סרטוני YouTube', {
      message: err.message,
    });
  });
}, SIX_HOURS_MS);
