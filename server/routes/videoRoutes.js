import { Router } from 'express';
import {
  createVideo,
  getVideoById,
  listVideos,
  updateVideo,
  deleteVideo,
  recordVideoView,
  getRelatedVideos,
  getShortsVideos, // 💡 ייבוא פונקציית השורטס
} from '../controllers/videoController.js';
import { optionalAuth, protect } from '../middleware/authMiddleware.js';
import { verifyOwnership } from '../middleware/verifyOwnership.js';
import { validateRequest } from '../middleware/validate.js';

const router = Router();

// שליפת רשימת סרטונים וסינון
router.get('/', listVideos);

// 💡 שליפת פיד סרטוני Shorts (חובה לרשום לפני /:id כדי למנוע התנגשות נתיבים)
router.get('/shorts', getShortsVideos);

// שליפת סרטון בודד לפי ID (כולל ולידציה)
router.get(
  '/:id',
  validateRequest({ params: { id: { required: true, objectId: true } } }),
  getVideoById
);

// שליפת סרטונים מומלצים/קשורים בסרגל צד
router.get('/:id/related', getRelatedVideos);

// נתיבי ניהול ופרסום סרטונים (משימה #14)
router.post('/', protect, createVideo);
router.put('/:id', protect, verifyOwnership('Video'), updateVideo);
router.delete('/:id', protect, verifyOwnership('Video'), deleteVideo);
router.post(
  '/:id/view',
  validateRequest({ params: { id: { required: true, objectId: true } } }),
  optionalAuth,
  recordVideoView
);

export default router;