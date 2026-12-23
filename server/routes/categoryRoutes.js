import { Router } from 'express';
import {
  getCategoriesHandler,
  createCategoryHandler,
  updateCategoryHandler,
  deleteCategoryHandler
} from '../controllers/categoryController.js';
import { protect, requireAdmin } from '../middleware/authMiddleware.js';

const router = Router();

// 🟢 שליפת קטגוריות - פתוח לכל הגולשים
router.get('/', getCategoriesHandler);

// 🛡️ פעולות ניהול - מוגנות למנהל מערכת בלבד (protect + requireAdmin)
router.post('/', protect, requireAdmin, createCategoryHandler);
router.put('/:id', protect, requireAdmin, updateCategoryHandler);
router.delete('/:id', protect, requireAdmin, deleteCategoryHandler);

export default router;
