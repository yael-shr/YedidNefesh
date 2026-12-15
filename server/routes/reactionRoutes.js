import { Router } from 'express';
import { protect } from '../middleware/authMiddleware.js';
import { postToggleReaction } from '../controllers/reactionController.js';

const router = Router();

router.post('/', protect, postToggleReaction);

export default router;