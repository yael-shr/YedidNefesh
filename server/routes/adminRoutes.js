import { Router } from 'express';
import {
  listUsersHandler,
  updateUserStatusHandler,
  listCampaignsHandler,
  reviewCampaignHandler,
  listReportsHandler,
  resolveReportHandler,
  listChannelsHandler,
  updateChannelStatusHandler,
} from '../controllers/adminController.js';
import { protect, requireAdmin } from '../middleware/authMiddleware.js';

const router = Router();

// כל נתיבי /api/v1/admin מוגנים למנהל מערכת בלבד
router.use(protect, requireAdmin);

// משתמשים
router.get('/users', listUsersHandler);
router.put('/users/:id/status', updateUserStatusHandler);

// קמפיינים
router.get('/campaigns', listCampaignsHandler);
router.put('/campaigns/:id/review', reviewCampaignHandler);

// דיווחים
router.get('/reports', listReportsHandler);
router.put('/reports/:id/resolve', resolveReportHandler);

// ערוצים (חדש)
router.get('/channels', listChannelsHandler);
router.put('/channels/:id/status', updateChannelStatusHandler);

export default router;