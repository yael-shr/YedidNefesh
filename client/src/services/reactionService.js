import api from './api';

export async function toggleReaction({ targetType, targetId, type = 'like' }) {
  const response = await api.post('/reactions', {
    targetType,
    targetId,
    type,
  });
  return response.data.data;
}

export const toggleLike = ({ targetType, targetId }) =>
  toggleReaction({ targetType, targetId, type: 'like' });

export const toggleDislike = ({ targetType, targetId }) =>
  toggleReaction({ targetType, targetId, type: 'dislike' });