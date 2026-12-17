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

export const recordVideoView = async (videoId, { stoppedAtSec } = {}) => {
  const response = await api.post(`/videos/${videoId}/view`, { stoppedAtSec });
  return response.data.data;
};

export const getWatchHistory = async () => {
  const response = await api.get('/users/me/history');
  return response.data.data.history;
};

export const getVideoById = async (videoId) => {
  const response = await api.get(`/videos/${videoId}`);
  return response.data.data;
};

export const getActiveCategories = async () => {
  const response = await api.get('/categories');
  return response.data.data;
};