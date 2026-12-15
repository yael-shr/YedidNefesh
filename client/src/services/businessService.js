import api from './api';

export const createBusinessProfile = async (payload) => {
  const response = await api.post('/business-profiles', payload);
  return response.data.data;
};
