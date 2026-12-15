import api from './api';

export async function toggleSubscription(channelId) {
  const response = await api.post('/subscriptions', { channelId });
  return response.data.data;
}

export async function getSubscriptionStatus(channelId) {
  const response = await api.get(`/subscriptions/status/${channelId}`);
  return response.data.data;
}