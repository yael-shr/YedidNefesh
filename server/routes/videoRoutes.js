import { Router } from 'express';
import {
  createVideo,
  updateVideo,
  deleteVideo,
} from '../controllers/videoController.js';
import { protect } from '../middleware/authMiddleware.js';
import { verifyOwnership } from '../middleware/verifyOwnership.js';

const router = Router();

// נתיבי ניהול ופרסום סרטונים (משימה #14)
router.post('/', protect, createVideo);
router.put('/:id', protect, verifyOwnership('Video'), updateVideo);
router.delete('/:id', protect, verifyOwnership('Video'), deleteVideo);

// כאן מפתחת 3 תוסיף בהמשך: GET / , GET /:id , POST /:id/view

export default router;