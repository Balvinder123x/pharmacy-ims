import api from './apiClient.js';

export const login = (credentials) =>
  api.post('/auth/login', credentials).then((r) => r.data.data);

export const register = (payload) =>
  api.post('/auth/register', payload).then((r) => r.data.data);

export const fetchProfile = () => api.get('/auth/me').then((r) => r.data.data);

export const createStaff = (payload) =>
  api.post('/auth/staff', payload).then((r) => r.data.data);
