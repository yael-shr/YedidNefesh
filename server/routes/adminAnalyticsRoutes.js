import { Router } from 'express';
import { protect, requireAdmin } from '../middleware/authMiddleware.js';
import {
  getTrendsAnalytics,
  getCategoryDistribution,
  getTopChannels,
  getCampaignsAnalytics,
} from '../controllers/adminAnalyticsController.js';

const router = Router();

router.use(protect, requireAdmin);

router.get('/trends', getTrendsAnalytics);
router.get('/categories', getCategoryDistribution);
router.get('/top-channels', getTopChannels);
router.get('/campaigns', getCampaignsAnalytics);

export default router;