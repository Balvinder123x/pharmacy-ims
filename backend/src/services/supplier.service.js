import * as supplierModel from '../models/supplier.model.js';
import { ApiError } from '../utils/ApiError.js';
import { parsePagination, parseSort } from '../utils/pagination.js';

const SORTABLE = ['name', 'created_at'];

export const listSuppliers = async (query) => {
  const { page, limit, offset } = parsePagination(query);
  const sort = parseSort(query, SORTABLE, 'name');
  const { rows, total } = await supplierModel.findAll({
    search: query.search?.trim() || null,
    sort,
    limit,
    offset,
  });
  return { rows, meta: { page, limit, total } };
};

export const getSupplier = async (id) => {
  const supplier = await supplierModel.findById(id);
  if (!supplier) throw ApiError.notFound('Supplier not found');

  const purchaseHistory = await supplierModel.findPurchaseHistory(id);
  const totals = purchaseHistory.reduce(
    (acc, row) => ({
      unitsSold: acc.unitsSold + Number(row.units_sold),
      revenue: acc.revenue + Number(row.revenue),
    }),
    { unitsSold: 0, revenue: 0 }
  );

  return { ...supplier, purchaseHistory, totals };
};

export const createSupplier = async (data) => {
  const id = await supplierModel.insert(data);
  return supplierModel.findById(id);
};

export const updateSupplier = async (id, data) => {
  const affected = await supplierModel.update(id, data);
  if (!affected) throw ApiError.notFound('Supplier not found');
  return supplierModel.findById(id);
};

export const deleteSupplier = async (id) => {
  const affected = await supplierModel.remove(id);
  if (!affected) throw ApiError.notFound('Supplier not found');
};
