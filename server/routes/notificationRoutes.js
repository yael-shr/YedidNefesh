import { Router } from 'express';
import { protect } from '../middleware/authMiddleware.js';
import {
  listNotifications,
  readNotification,
  readAllNotifications,
} from '../controllers/notificationController.js';

const router = Router();

router.use(protect);

router.get('/', listNotifications);
router.patch('/read-all', readAllNotifications);
router.patch('/:id/read', readNotification);

export default router;