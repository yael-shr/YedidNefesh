import api from './api';

export const getFavoriteErrorMessage = (error, fallback) => {
  const message = error?.response?.data?.error?.message;
  if (error?.response?.status === 404 && message?.startsWith('Not Found -')) {
    return 'שירות המועדפים לא נמצא. יש להפעיל מחדש את שרת ה-API.';
  }
  return message || fallback;
};

export const getFavorites = async () => {
  const response = await api.get('/users/me/favorites');
  return response.data.data.favorites;
};

export const addFavorite = async (videoId) => {
  const response = await api.put(`/users/me/favorites/${videoId}`);
  return response.data.data;
};

export const removeFavorite = async (videoId) => {
  const response = await api.delete(`/users/me/favorites/${videoId}`);
  return response.data.data;
};

export const toggleFavorite = async (videoId, isFavorite) => {
  const result = isFavorite
    ? await removeFavorite(videoId)
    : await addFavorite(videoId);
  return result.isFavorite;
};
