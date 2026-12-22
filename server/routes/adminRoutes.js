import { Router } from 'express';
import { updateUserStatusHandler } from '../controllers/adminController.js';
import { protect, requireAdmin } from '../middleware/authMiddleware.js';

const router = Router();

// כל נתיבי /api/v1/admin מוגנים למנהל מערכת בלבד
router.use(protect, requireAdmin);

// חסימה / שחרור של משתמש
router.put('/users/:id/status', updateUserStatusHandler);

export default router;