import api from './api';

export const publishVideo = async (videoData) => {
  const response = await api.post('/videos', videoData);
  return response.data.data;
};

export const updateVideo = async (videoId, videoData) => {
  const response = await api.put(`/videos/${videoId}`, videoData);
  return response.data.data;
};

export const deleteVideo = async (videoId) => {
  const response = await api.delete(`/videos/${videoId}`);
  return response.data.data;
};

export const getVideos = async ({ search = '', categoryId = '' } = {}) => {
  const params = {};
  if (search.trim()) params.search = search.trim();
  if (categoryId) params.categoryId = categoryId;

  const response = await api.get('/videos', { params });
  return response.data.data.videos;
};

export const recordVideoView = async (videoId, { stoppedAtSec } = {}) => {
  const response = await api.post(`/videos/${videoId}/view`, { stoppedAtSec });
  return response.data.data;
};

export const getWatchHistory = async () => {
  const response = await api.get('/users/me/history');
  return response.data.data.history;
};

export const removeFromHistory = async (videoId) => {
  const response = await api.delete(`/users/me/history/${videoId}`);
  return response.data.data;
};

export const clearWatchHistory = async () => {
  const response = await api.delete('/users/me/history');
  return response.data.data;
};

export const removeSelectedFromHistory = async (videoIds) => {
  const response = await api.delete('/users/me/history', { data: { videoIds } });
  return response.data.data;
};

export const getVideoById = async (videoId) => {
  const response = await api.get(`/videos/${videoId}`);
  return response.data.data;
};

export const getActiveCategories = async () => {
  const response = await api.get('/categories');
  return response.data.data;
};

/**
 * שליפת סרטונים מומלצים/קשורים עבור עמוד הצפייה
 */
export const getRelatedVideosApi = async (videoId, limit = 10) => {
  const res = await api.get(`/videos/${videoId}/related?limit=${limit}`);
  return res.data?.data?.videos || res.data?.videos || [];
};
/**
 * שליפת פיד סרטוני Shorts
 */
export const getShortsApi = async (limit = 20) => {
  const res = await api.get(`/videos/shorts?limit=${limit}`);
  return res.data?.data?.videos || res.data?.videos || [];
};