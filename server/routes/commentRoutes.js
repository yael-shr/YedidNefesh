import { Router } from 'express';
import {
  getVideoComments,
  addVideoComment,
  editVideoComment,
  deleteVideoComment,
} from '../controllers/commentController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/validate.js';

const router = Router({ mergeParams: true });

router.get('/', getVideoComments);
router.post('/', validateRequest({
  params: { videoId: { required: true, objectId: true } },
  body: { text: { required: true, type: 'string', maxLength: 1000 } },
}), protect, addVideoComment);
router.patch('/:commentId', protect, editVideoComment);
router.delete('/:commentId', protect, deleteVideoComment);

export default router;