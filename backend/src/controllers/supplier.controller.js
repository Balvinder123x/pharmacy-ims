import * as supplierService from '../services/supplier.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ok, created, paginated } from '../utils/apiResponse.js';

export const list = asyncHandler(async (req, res) => {
  const { rows, meta } = await supplierService.listSuppliers(req.query);
  paginated(res, rows, meta);
});

export const getOne = asyncHandler(async (req, res) => {
  ok(res, await supplierService.getSupplier(req.params.id));
});

export const create = asyncHandler(async (req, res) => {
  created(res, await supplierService.createSupplier(req.body), 'Supplier added');
});

export const update = asyncHandler(async (req, res) => {
  ok(res, await supplierService.updateSupplier(req.params.id, req.body), 'Supplier updated');
});

export const remove = asyncHandler(async (req, res) => {
  await supplierService.deleteSupplier(req.params.id);
  ok(res, null, 'Supplier deleted');
});
