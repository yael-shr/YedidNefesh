import express from 'express';
import {
  addFavorite,
  getMe,
  getMyFavorites,
  removeFavorite,
  updateMe,
  searchMentionUsers,
} from '../controllers/userController.js';
import {
  clearWatchHistory,
  getWatchHistory,
  removeFromHistory,
} from '../controllers/videoController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/mentions', protect, searchMentionUsers);
router.get('/me/favorites', protect, getMyFavorites);
router.put('/me/favorites/:videoId', protect, addFavorite);
router.delete('/me/favorites/:videoId', protect, removeFavorite);
router.get('/me/history', protect, getWatchHistory);
router.delete('/me/history/:videoId', protect, removeFromHistory);
router.delete('/me/history', protect, clearWatchHistory);
router.get('/me', protect, getMe);
router.put('/me', protect, updateMe);

export default router;