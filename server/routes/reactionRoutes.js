import { Router } from 'express';
import { protect } from '../middleware/authMiddleware.js';
import {
  getReaction,
  postToggleReaction,
} from '../controllers/reactionController.js';

const router = Router();

router.get('/', protect, getReaction);
router.post('/', protect, postToggleReaction);

export default router;