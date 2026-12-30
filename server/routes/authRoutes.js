import express from 'express';
import { rateLimit } from 'express-rate-limit';
import { validateRequest } from '../middleware/validate.js';
import {
  register,
  login,
  refreshToken,
  logout,
  forgotPassword,
  resetPassword,
} from '../controllers/authController.js';import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'RATE_LIMITED',
      message: 'יותר מדי בקשות. נסו שוב מאוחר יותר',
      details: [],
    },
  },
});

router.use(['/login', '/register', '/forgot-password', '/reset-password'], authLimiter);

router.post('/register', validateRequest({
  body: {
    email: { required: true, type: 'string', maxLength: 254 },
    password: { required: true, type: 'string', maxLength: 128 },
    username: { required: true, type: 'string', maxLength: 30 },
    displayName: { required: true, type: 'string', maxLength: 100 },
  },
}), register);
router.post('/login', validateRequest({
  body: {
    email: { required: true, type: 'string', maxLength: 254 },
    password: { required: true, type: 'string', maxLength: 128 },
  },
}), login);
router.post('/refresh', refreshToken);
router.post('/logout', protect, logout);
router.post('/forgot-password', validateRequest({
  body: {
    email: { required: true, type: 'string', maxLength: 254, email: true },
  },
}), forgotPassword);
router.post('/reset-password/:token', resetPassword);

export default router;