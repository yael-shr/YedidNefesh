import { Router } from 'express';
import {
  createChannel,
  getChannel,
  updateChannel,
} from '../controllers/channelController.js';
import { protect, optionalAuth, requireAdmin  } from '../middleware/authMiddleware.js';
import { verifyOwnership } from '../middleware/verifyOwnership.js';
import { blockChannelHandler } from '../controllers/channelController.js';

const router = Router();

router.post('/', protect, createChannel);
router.put('/:id/block', protect, requireAdmin, blockChannelHandler);
router.get('/:id', optionalAuth, getChannel);
router.put('/:id', protect, verifyOwnership('Channel'), updateChannel);
export default router;