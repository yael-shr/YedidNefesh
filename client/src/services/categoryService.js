
import api from './api';

// שליפת כל הקטגוריות
export const getCategoriesApi = async () => {
  const res = await api.get('/categories');
  return res.data?.data?.categories || res.data?.categories || [];
};

// הוספת קטגוריה חדשה (Admin בלבד)
export const createCategoryApi = async (categoryData) => {
  const res = await api.post('/categories', categoryData);
  return res.data?.data?.category || res.data?.category;
};

// עריכת קטגוריה (Admin בלבד)
export const updateCategoryApi = async (id, categoryData) => {
  const res = await api.put(`/categories/${id}`, categoryData);
  return res.data?.data?.category || res.data?.category;
};

// השבתת / מחיקת קטגוריה (Admin בלבד)
export const deleteCategoryApi = async (id) => {
  const res = await api.delete(`/categories/${id}`);
  return res.data;
};
