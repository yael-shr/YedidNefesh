import { Router } from 'express';
import Category from '../models/Core/Category.js';
import { sendSuccess } from '../utils/responseEnvelope.js';

const router = Router();

router.get('/', async (req, res, next) => {
  try {
    const categories = await Category.find({ isActive: true }).sort({ name: 1 }).lean();
    sendSuccess(res, { categories });
  } catch (err) {
    next(err);
  }
});

export default router;