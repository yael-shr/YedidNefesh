import api from './api';

export const getHealthStatus = async () => {
  const response = await api.get('/health');
  return response.data;
};

export const getCategories = async () => {
  const response = await api.get('/categories');
  return response.data;
};

export const getFeed = async ({
  categoryId = null,
  page = 1,
  limit = 30,
} = {}) => {
  const params = { page, limit };

  if (categoryId && categoryId !== 'all') {
    params.categoryId = categoryId;
  }

  const response = await api.get('/feed', { params });
  return response.data;
};