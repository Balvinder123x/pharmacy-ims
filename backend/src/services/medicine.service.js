import fs from 'fs/promises';
import path from 'path';
import * as medicineModel from '../models/medicine.model.js';
import * as inventoryModel from '../models/inventory.model.js';
import { withTransaction } from '../config/db.js';
import { ApiError } from '../utils/ApiError.js';
import { parsePagination, parseSort } from '../utils/pagination.js';
import { CHANGE_TYPE } from '../config/constants.js';

const toNumberOrNull = (value) =>
  value === undefined || value === '' || value === null ? null : Number(value);

export const listMedicines = async (query) => {
  const { page, limit, offset } = parsePagination(query);
  const sort = parseSort(query, medicineModel.SORTABLE_COLUMNS, 'name');

  const { rows, total } = await medicineModel.findAll({
    search: query.search?.trim() || null,
    categoryId: toNumberOrNull(query.categoryId),
    supplierId: toNumberOrNull(query.supplierId),
    status: query.status || null,
    sort,
    limit,
    offset,
  });

  return { rows, meta: { page, limit, total } };
};

export const getMedicine = async (id) => {
  const medicine = await medicineModel.findById(id);
  if (!medicine) throw ApiError.notFound('Medicine not found');
  return medicine;
};

/**
 * Creating a medicine also writes its opening stock to the audit trail, so the
 * inventory history is complete from day one. Both writes share a transaction.
 */
export const createMedicine = async (data, userId) => {
  const stock = Number(data.stock) || 0;

  const id = await withTransaction(async (conn) => {
    const medicineId = await medicineModel.insert({ ...data, stock });

    if (stock > 0) {
      await inventoryModel.insertLog(
        {
          medicineId,
          changeType: CHANGE_TYPE.INITIAL,
          quantityDelta: stock,
          stockAfter: stock,
          performedBy: userId,
          note: 'Opening stock',
        },
        conn
      );
    }
    return medicineId;
  });

  return medicineModel.findById(id);
};

/** Stock is deliberately NOT editable here — it only moves via /inventory. */
export const updateMedicine = async (id, data) => {
  const existing = await medicineModel.findById(id);
  if (!existing) throw ApiError.notFound('Medicine not found');

  await medicineModel.update(id, data);

  // Remove the old file only after the row points at the new one.
  if (data.imageUrl && existing.image_url && existing.image_url !== data.imageUrl) {
    await deleteImageFile(existing.image_url);
  }

  return medicineModel.findById(id);
};

export const deleteMedicine = async (id) => {
  const existing = await medicineModel.findById(id);
  if (!existing) throw ApiError.notFound('Medicine not found');

  // The FK from order_items is ON DELETE RESTRICT, so MySQL will refuse to
  // delete a medicine that appears in any order. That is intentional: deleting
  // it would silently corrupt historical invoices.
  await medicineModel.remove(id);
  if (existing.image_url) await deleteImageFile(existing.image_url);
};

const deleteImageFile = async (imageUrl) => {
  try {
    const filename = path.basename(imageUrl);
    await fs.unlink(path.resolve('uploads', filename));
  } catch {
    // File already gone — nothing to clean up.
  }
};
