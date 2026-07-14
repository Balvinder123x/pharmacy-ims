import api from './apiClient.js';

export const fetchAlerts = () => api.get('/inventory/alerts').then((r) => r.data.data);

export const fetchHistory = (params) => api.get('/inventory/history', { params }).then((r) => r.data);

export const restock = (id, payload) =>
  api.post(`/inventory/${id}/restock`, payload).then((r) => r.data.data);

export const adjustStock = (id, payload) =>
  api.post(`/inventory/${id}/adjust`, payload).then((r) => r.data.data);

export const discardExpired = (id, payload) =>
  api.post(`/inventory/${id}/discard`, payload).then((r) => r.data.data);
