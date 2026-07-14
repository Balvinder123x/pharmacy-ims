import api from './apiClient.js';

export const fetchSuppliers = (params) => api.get('/suppliers', { params }).then((r) => r.data);
export const fetchSupplier = (id) => api.get(`/suppliers/${id}`).then((r) => r.data.data);
export const createSupplier = (payload) => api.post('/suppliers', payload).then((r) => r.data.data);
export const updateSupplier = (id, payload) => api.put(`/suppliers/${id}`, payload).then((r) => r.data.data);
export const deleteSupplier = (id) => api.delete(`/suppliers/${id}`);
