import { Router } from 'express';
import {
  createChannel,
  getChannel,
  updateChannel,
} from '../controllers/channelController.js';
import { protect, optionalAuth  } from '../middleware/authMiddleware.js';
import { verifyOwnership } from '../middleware/verifyOwnership.js';

const router = Router();

router.post('/', protect, createChannel);
router.get('/:id', optionalAuth, getChannel);
router.put('/:id', protect, verifyOwnership('Channel'), updateChannel);

export default router;