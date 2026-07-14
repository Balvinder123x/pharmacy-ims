import api from './apiClient.js';

export const fetchDashboard = () => api.get('/dashboard').then((r) => r.data.data);
