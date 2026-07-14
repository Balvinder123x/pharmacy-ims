import * as reportModel from '../models/report.model.js';
import { toCsv } from '../utils/csv.js';
import { ApiError } from '../utils/ApiError.js';

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const resolveRange = ({ startDate, endDate }) => {
  const today = new Date().toISOString().slice(0, 10);
  const defaultStart = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

  const from = startDate || defaultStart;
  const to = endDate || today;

  if (!DATE_PATTERN.test(from) || !DATE_PATTERN.test(to)) {
    throw ApiError.badRequest('Dates must be in YYYY-MM-DD format');
  }
  if (from > to) throw ApiError.badRequest('Start date must be on or before end date');

  return { startDate: from, endDate: to };
};

export const getSalesReport = async (query) => {
  const range = resolveRange(query);
  const rows = await reportModel.getSalesReport(range);

  const totals = rows.reduce(
    (acc, row) => ({
      units: acc.units + Number(row.quantity),
      revenue: acc.revenue + Number(row.subtotal),
    }),
    { units: 0, revenue: 0 }
  );

  return { range, rows, totals, orderCount: new Set(rows.map((r) => r.order_id)).size };
};

export const getInventoryReport = async () => {
  const rows = await reportModel.getInventoryReport();
  const totals = rows.reduce(
    (acc, row) => ({
      units: acc.units + Number(row.stock),
      value: acc.value + Number(row.stock_value),
    }),
    { units: 0, value: 0 }
  );
  return { rows, totals };
};

const SALES_COLUMNS = [
  { key: 'order_id', label: 'Order ID' },
  { key: 'order_date', label: 'Date' },
  { key: 'status', label: 'Status' },
  { key: 'customer', label: 'Customer' },
  { key: 'medicine', label: 'Medicine' },
  { key: 'batch_number', label: 'Batch' },
  { key: 'quantity', label: 'Qty' },
  { key: 'unit_price', label: 'Unit Price' },
  { key: 'subtotal', label: 'Subtotal' },
];

const INVENTORY_COLUMNS = [
  { key: 'medicine', label: 'Medicine' },
  { key: 'batch_number', label: 'Batch' },
  { key: 'manufacturer', label: 'Manufacturer' },
  { key: 'category', label: 'Category' },
  { key: 'supplier', label: 'Supplier' },
  { key: 'price', label: 'Price' },
  { key: 'stock', label: 'Stock' },
  { key: 'low_stock_threshold', label: 'Reorder Level' },
  { key: 'expiry_date', label: 'Expiry' },
  { key: 'stock_value', label: 'Stock Value' },
  { key: 'status', label: 'Status' },
];

export const buildSalesCsv = async (query) => {
  const { rows, range } = await getSalesReport(query);
  return {
    filename: `sales-report_${range.startDate}_to_${range.endDate}.csv`,
    csv: toCsv(SALES_COLUMNS, rows),
  };
};

export const buildInventoryCsv = async () => {
  const { rows } = await getInventoryReport();
  return {
    filename: `inventory-report_${new Date().toISOString().slice(0, 10)}.csv`,
    csv: toCsv(INVENTORY_COLUMNS, rows),
  };
};
