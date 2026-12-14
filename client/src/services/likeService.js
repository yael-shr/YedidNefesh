import api from './api';

export async function toggleLike({ targetType, targetId }) {
  const response = await api.post('/likes', { targetType, targetId });
  return response.data.data;
}