import { Router } from 'express';
import { optionalAuth } from '../middleware/authMiddleware.js';
import { getFeedController } from '../controllers/feedController.js';

const router = Router();

router.get('/', optionalAuth, getFeedController);

export default router;