import { Router } from 'express';
import {
  createVideo,
  getVideoById,
  listVideos,
  updateVideo,
  deleteVideo,
  recordVideoView,
} from '../controllers/videoController.js';
import { optionalAuth, protect } from '../middleware/authMiddleware.js';
import { verifyOwnership } from '../middleware/verifyOwnership.js';

const router = Router();

router.get('/', listVideos);
router.get('/:id', getVideoById);

// נתיבי ניהול ופרסום סרטונים (משימה #14)
router.post('/', protect, createVideo);
router.put('/:id', protect, verifyOwnership('Video'), updateVideo);
router.delete('/:id', protect, verifyOwnership('Video'), deleteVideo);
router.post('/:id/view', optionalAuth, recordVideoView);

export default router;