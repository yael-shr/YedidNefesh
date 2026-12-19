import api from './api';

export async function toggleReaction({ targetType, targetId, type = 'like', videoId }) {
  const payload = {
    targetType,
    targetId,
    type,
    ...(videoId ? { videoId } : {}),
  };

  const response = await api.post('/reactions', payload);
  return response.data.data;
}

export const toggleLike = ({ targetType, targetId, videoId }) =>
  toggleReaction({ targetType, targetId, type: 'like', videoId });

export const toggleDislike = ({ targetType, targetId, videoId }) =>
  toggleReaction({ targetType, targetId, type: 'dislike', videoId });