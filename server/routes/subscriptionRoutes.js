import { Router } from 'express';
import { protect } from '../middleware/authMiddleware.js';
import {
  toggleChannelSubscription,
  fetchSubscriptionStatus,
  fetchSubscribedChannels,
} from '../controllers/subscriptionController.js';

const router = Router();

router.post('/', protect, toggleChannelSubscription);
router.get('/mine', protect, fetchSubscribedChannels);
router.get('/status/:channelId', protect, fetchSubscriptionStatus);

export default router;