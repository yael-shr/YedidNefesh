import { Router } from 'express';
import {
  getVideoComments,
  addVideoComment,
  editVideoComment,
  deleteVideoComment,
} from '../controllers/commentController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = Router({ mergeParams: true });

router.get('/', getVideoComments);
router.post('/', protect, addVideoComment);
router.patch('/:commentId', protect, editVideoComment);
router.delete('/:commentId', protect, deleteVideoComment);

export default router;