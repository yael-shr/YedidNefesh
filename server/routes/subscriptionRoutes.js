import { Router } from 'express';
import { protect } from '../middleware/authMiddleware.js';
import {
  toggleChannelSubscription,
  fetchSubscriptionStatus,
} from '../controllers/subscriptionController.js';

const router = Router();

router.post('/', protect, toggleChannelSubscription);
router.get('/status/:channelId', fetchSubscriptionStatus);

export default router;