import { Router } from 'express';
import { getVideoComments, addVideoComment } from '../controllers/commentController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = Router({ mergeParams: true });

router.get('/', getVideoComments);
router.post('/', protect, addVideoComment);

export default router;