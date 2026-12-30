import http from 'http';
import dotenv from 'dotenv';
import app from './app.js';
import connectDB from './config/db.js';
import { initSocket } from './socket.js';
import { recheckStaleVideos } from './services/videoService.js';
import { getAllowedOrigins, validateEnvironment } from './config/env.js';
import { logger } from './utils/logger.js';
import mongoose from 'mongoose';

dotenv.config();
validateEnvironment();

const PORT = process.env.PORT || 5000;
const httpServer = http.createServer(app);
const io = initSocket(httpServer, getAllowedOrigins());

const SIX_HOURS_MS = 6 * 60 * 60 * 1000;
let staleVideoInterval;
let isShuttingDown = false;

async function gracefulShutdown(signal) {
  if (isShuttingDown) return;
  isShuttingDown = true;
  logger.info(`Received ${signal}; shutting down gracefully`);

  if (staleVideoInterval) clearInterval(staleVideoInterval);

  try {
    if (httpServer.listening) {
      await new Promise((resolve) => io.close(resolve));
    }
    await mongoose.disconnect();
    logger.info('Graceful shutdown complete');
  } catch (error) {
    logger.error('Graceful shutdown failed', { message: error.message });
    process.exitCode = 1;
  }
}

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

connectDB()
  .then(() => {
    if (isShuttingDown) return;

    httpServer.listen(PORT, () => {
      logger.info(`Server running on port ${PORT}`);
    });

    // הפעלת בדיקת זמינות YouTube oEmbed אוטומטית כל 6 שעות
    staleVideoInterval = setInterval(() => {
      recheckStaleVideos(20).catch((err) => {
        logger.error('שגיאה בסריקה האוטומטית של סרטוני YouTube', {
          message: err.message,
        });
      });
    }, SIX_HOURS_MS);
  })
  .catch((err) => {
    logger.error('Failed to start server', { message: err.message });
    process.exitCode = 1;
    gracefulShutdown('startup failure');
  });
