import { Router } from 'express';
import { protect } from '../middleware/authMiddleware.js';
import { postToggleLike } from '../controllers/likeController.js';

const router = Router();

router.post('/', protect, postToggleLike);

export default router;