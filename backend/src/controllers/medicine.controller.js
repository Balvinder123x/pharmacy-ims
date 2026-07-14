import * as medicineService from '../services/medicine.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ok, created, paginated } from '../utils/apiResponse.js';
import { env } from '../config/env.js';

/** Turns an uploaded file into the public URL we store on the row. */
const imageUrlFrom = (req) => (req.file ? `${env.serverUrl}/uploads/${req.file.filename}` : null);

/** Multipart bodies arrive as strings, so numbers are cast here at the edge. */
const toMedicinePayload = (req) => ({
  name: req.body.name,
  manufacturer: req.body.manufacturer,
  batchNumber: req.body.batchNumber,
  categoryId: Number(req.body.categoryId),
  supplierId: req.body.supplierId ? Number(req.body.supplierId) : null,
  price: Number(req.body.price),
  stock: Number(req.body.stock) || 0,
  lowStockThreshold: Number(req.body.lowStockThreshold) || 10,
  expiryDate: req.body.expiryDate,
  imageUrl: imageUrlFrom(req),
});

export const list = asyncHandler(async (req, res) => {
  const { rows, meta } = await medicineService.listMedicines(req.query);
  paginated(res, rows, meta);
});

export const getOne = asyncHandler(async (req, res) => {
  ok(res, await medicineService.getMedicine(req.params.id));
});

export const create = asyncHandler(async (req, res) => {
  const medicine = await medicineService.createMedicine(toMedicinePayload(req), req.user.id);
  created(res, medicine, 'Medicine added');
});

export const update = asyncHandler(async (req, res) => {
  const medicine = await medicineService.updateMedicine(req.params.id, toMedicinePayload(req));
  ok(res, medicine, 'Medicine updated');
});

export const remove = asyncHandler(async (req, res) => {
  await medicineService.deleteMedicine(req.params.id);
  ok(res, null, 'Medicine deleted');
});
