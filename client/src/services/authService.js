import axiosInstance from './api.js';

export const loginApi = async (email, password) => {
  const { data } = await axiosInstance.post('/auth/login', { email, password });
  return data.data; // מחזיר { accessToken, user }
};

export const registerApi = async (formData) => {
  const { data } = await axiosInstance.post('/auth/register', formData);
  return data.data; // מחזיר { accessToken, user }
};

export const logoutApi = async () => {
  const { data } = await axiosInstance.post('/auth/logout');
  return data.data;
};

export const refreshApi = async () => {
  const { data } = await axiosInstance.post('/auth/refresh');
  return data.data; // מחזיר { accessToken }
};