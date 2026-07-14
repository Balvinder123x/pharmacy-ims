import api from './apiClient.js';
import { TOKEN_KEY } from '../utils/constants.js';

export const fetchSalesReport = (params) =>
  api.get('/reports/sales', { params }).then((r) => r.data.data);

export const fetchInventoryReport = () =>
  api.get('/reports/inventory').then((r) => r.data.data);

/**
 * CSV download. Axios must be told to expect a Blob, otherwise it parses the
 * bytes as text and the saved file can be corrupted.
 */
const downloadBlob = (blob, filename) => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
};

export const exportSalesCsv = async (params) => {
  const response = await api.get('/reports/sales/export', { params, responseType: 'blob' });
  downloadBlob(response.data, 'sales-report.csv');
};

export const exportInventoryCsv = async () => {
  const response = await api.get('/reports/inventory/export', { responseType: 'blob' });
  downloadBlob(response.data, 'inventory-report.csv');
};

export { TOKEN_KEY };
