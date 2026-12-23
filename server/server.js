import http from 'http';
import dotenv from 'dotenv';
import app from './app.js';
import connectDB from './config/db.js';
import { initSocket } from './socket.js';
import { recheckStaleVideos } from './services/videoService.js';

dotenv.config();

const PORT = process.env.PORT || 5000;
const httpServer = http.createServer(app);

const allowedOrigins = process.env.CLIENT_URL
  ? process.env.CLIENT_URL.split(',').map((origin) => origin.trim()).filter(Boolean)
  : [];

initSocket(httpServer, allowedOrigins);

connectDB()
  .then(() => {
    httpServer.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });

// הפעלת בדיקת זמינות YouTube oEmbed אוטומטית כל 6 שעות
const SIX_HOURS_MS = 6 * 60 * 60 * 1000;
setInterval(() => {
  recheckStaleVideos(20).catch((err) => {
    console.error('שגיאה בסריקה האוטומטית של סרטוני YouTube:', err);
  });
}, SIX_HOURS_MS);
