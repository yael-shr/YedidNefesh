import * as categoryService from '../services/categoryService.js';
import { sendSuccess } from '../utils/responseEnvelope.js';

// GET /api/v1/categories
export const getCategoriesHandler = async (req, res, next) => {
  try {
    const categories = await categoryService.getAllActiveCategories();
    sendSuccess(res, { categories });
  } catch (err) {
    next(err);
  }
};

// POST /api/v1/categories (Admin)
export const createCategoryHandler = async (req, res, next) => {
  try {
    const category = await categoryService.createCategory(req.body);
    sendSuccess(res, { category }, 201);
  } catch (err) {
    next(err);
  }
};

// PUT /api/v1/categories/:id (Admin)
export const updateCategoryHandler = async (req, res, next) => {
  try {
    const { id } = req.params;
    const category = await categoryService.updateCategory(id, req.body);
    sendSuccess(res, { category });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/v1/categories/:id (Admin)
export const deleteCategoryHandler = async (req, res, next) => {
  try {
    const { id } = req.params;
    await categoryService.deleteCategory(id);
    sendSuccess(res, { message: 'הקטגוריה הושבתה בהצלחה' });
  } catch (err) {
    next(err);
  }
};