import api from './apiClient.js';

export const fetchOrders = (params) => api.get('/orders', { params }).then((r) => r.data);
export const fetchOrder = (id) => api.get(`/orders/${id}`).then((r) => r.data.data);
export const fetchInvoice = (id) => api.get(`/orders/${id}/invoice`).then((r) => r.data.data);

export const placeOrder = (items) => api.post('/orders', { items }).then((r) => r.data.data);

export const updateOrderStatus = (id, status) =>
  api.patch(`/orders/${id}/status`, { status }).then((r) => r.data.data);
