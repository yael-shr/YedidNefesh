import { Router } from 'express';
import { protect } from '../middleware/authMiddleware.js';
import {
  getShareRecipients,
  sendDirectVideoShare,
} from '../controllers/shareController.js';

const router = Router();

router.use(protect);

router.get('/users', getShareRecipients);
router.post('/video', sendDirectVideoShare);

export default router;