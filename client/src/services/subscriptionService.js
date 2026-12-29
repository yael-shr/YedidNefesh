import api from './api';

export async function toggleSubscription(channelId) {
  const response = await api.post('/subscriptions', { channelId });
  window.dispatchEvent(
    new CustomEvent('subscriptions:changed', {
      detail: response.data.data,
    })
  );
  return response.data.data;
}

export async function getSubscriptionStatus(channelId) {
  const response = await api.get(`/subscriptions/status/${channelId}`);
  return response.data.data;
}

export async function getMySubscriptions() {
  const response = await api.get('/subscriptions/mine');
  return response.data.data.channels;
}