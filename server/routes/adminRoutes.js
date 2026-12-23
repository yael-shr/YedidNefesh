import { Router } from 'express';
import {
  listUsersHandler,
  updateUserStatusHandler,
  listCampaignsHandler,
  reviewCampaignHandler,
  listReportsHandler,
  resolveReportHandler,
} from '../controllers/adminController.js';

import { protect, requireAdmin } from '../middleware/authMiddleware.js';

const router = Router();

// כל נתיבי /api/v1/admin מוגנים למנהל מערכת בלבד
router.use(protect, requireAdmin);

// חסימה / שחרור של משתמש

router.get('/users', listUsersHandler);
router.put('/users/:id/status', updateUserStatusHandler);

router.get('/campaigns', listCampaignsHandler);
router.put('/campaigns/:id/review', reviewCampaignHandler);

router.get('/reports', listReportsHandler);
router.put('/reports/:id/resolve', resolveReportHandler);

export default router;