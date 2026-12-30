import axiosInstance from './api.js';

export const getMeApi = async () => {
  const { data } = await axiosInstance.get('/users/me');
  return data.data.user;
};

export const updateMeApi = async (profileData) => {
  const { data } = await axiosInstance.put('/users/me', profileData);
  return data.data.user;
};

export const searchMentionUsers = async (search = '') => {
  const { data } = await axiosInstance.get('/users/mentions', {
    params: { search, limit: 8 },
  });
  return data.data.users;
};