import express from 'express';
import { getMe, updateMe } from '../controllers/userController.js';
import { getWatchHistory } from '../controllers/videoController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/me/history', protect, getWatchHistory);
router.get('/me', protect, getMe);
router.put('/me', protect, updateMe);

export default router;