import api from './api';

export const getChannelById = async (channelId) => {
  const response = await api.get(`/channels/${channelId}`);
  return response.data.data;
};

export const createChannel = async (payload) => {
  const response = await api.post('/channels', payload);
  return response.data.data;
};

export const updateChannel = async (channelId, channelData) => {
  const response = await api.put(`/channels/${channelId}`, channelData);
  return response.data.data;
};