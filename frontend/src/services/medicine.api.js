import api from './apiClient.js';

export const fetchMedicines = (params) =>
  api.get('/medicines', { params }).then((r) => r.data);

export const fetchMedicine = (id) => api.get(`/medicines/${id}`).then((r) => r.data.data);

/**
 * Medicines carry an image, so the payload goes out as multipart/form-data.
 * The browser sets the boundary header itself — do not set Content-Type here.
 */
const toFormData = (values) => {
  const form = new FormData();
  Object.entries(values).forEach(([key, value]) => {
    if (value === null || value === undefined || value === '') return;
    form.append(key, value);
  });
  return form;
};

export const createMedicine = (values) =>
  api.post('/medicines', toFormData(values)).then((r) => r.data.data);

export const updateMedicine = (id, values) =>
  api.put(`/medicines/${id}`, toFormData(values)).then((r) => r.data.data);

export const deleteMedicine = (id) => api.delete(`/medicines/${id}`);
