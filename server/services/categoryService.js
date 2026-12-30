import Category from '../models/Core/Category.js';
import { AppError } from '../utils/responseEnvelope.js';

// שליפת כל הקטגוריות הפעילות (עבור כל הגולשים)
export const getAllActiveCategories = async () => {
  return await Category.find({ isActive: true }).sort({ name: 1 }).lean();
};

// שליפת כל הקטגוריות כולל מבוטלות (עבור מנהל מערכת)
export const getAllCategoriesForAdmin = async () => {
  return await Category.find().sort({ name: 1 }).lean();
};

// הוספת קטגוריה חדשה
export const createCategory = async ({ name, description, iconName }) => {
  if (!name || !name.trim()) {
    throw new AppError('שם הקטגוריה הוא שדה חובה', 400, 'BAD_REQUEST');
  }

  const trimmedName = name.trim();
  const slug = trimmedName.toLowerCase().replace(/\s+/g, '-');

  // 1️⃣ חיפוש האם הקטגוריה כבר קיימת במערכת (כולל מבוטלות)
  const existing = await Category.findOne({ $or: [{ name: trimmedName }, { slug }] });

  if (existing) {
    // 💡 אם הקטגוריה קיימת אך מבוטלת (isActive: false) -> נחזיר אותה לפעילות ונחדש את הפרטים!
    if (!existing.isActive) {
      existing.isActive = true;
      existing.name = trimmedName;
      existing.slug = slug;
      existing.description = description || '';
      if (iconName) existing.iconName = iconName;
      
      await existing.save();
      return existing;
    }

    // ❌ אם הקטגוריה כבר פעילה כרגע באתר -> נחזיר שגיאה
    throw new AppError('קטגוריה פעילה בשם זה כבר קיימת במערכת', 409, 'CONFLICT');
  }

  // 2️⃣ יצירת קטגוריה חדשה מאפס אם היא לא הייתה קיימת מעולם
  return await Category.create({
    name: trimmedName,
    slug,
    description: description || '',
    iconName: iconName || 'default-icon',
    isActive: true
  });
};

// עריכת קטגוריה קיימת
export const updateCategory = async (categoryId, { name, description, iconName, isActive }) => {
  const category = await Category.findById(categoryId);
  if (!category) {
    throw new AppError('הקטגוריה המבוקשת לא נמצאה', 404, 'NOT_FOUND');
  }

  if (name && name.trim() !== category.name) {
    const trimmedName = name.trim();
    const slug = trimmedName.toLowerCase().replace(/\s+/g, '-');

    const existing = await Category.findOne({
      _id: { $ne: categoryId },
      $or: [{ name: trimmedName }, { slug }]
    });

    if (existing) {
      throw new AppError('שם הקטגוריה החדש כבר תפוס במערכת', 409, 'CONFLICT');
    }

    category.name = trimmedName;
    category.slug = slug;
  }

  if (description !== undefined) category.description = description;
  if (iconName !== undefined) category.iconName = iconName;
  if (isActive !== undefined) category.isActive = Boolean(isActive);

  await category.save();
  return category;
};

// השבתת / מחיקת קטגוריה (Soft Delete)
export const deleteCategory = async (categoryId) => {
  const category = await Category.findById(categoryId);
  if (!category) {
    throw new AppError('הקטגוריה המבוקשת לא נמצאה', 404, 'NOT_FOUND');
  }

  category.isActive = false;
  await category.save();
  return category;
};
