import * as medicineModel from '../models/medicine.model.js';
import * as inventoryModel from '../models/inventory.model.js';
import { withTransaction } from '../config/db.js';
import { ApiError } from '../utils/ApiError.js';
import { parsePagination } from '../utils/pagination.js';
import { CHANGE_TYPE } from '../config/constants.js';

/**
 * The ONLY place stock changes outside of an order. Every change is written to
 * inventory_logs in the same transaction, so `medicines.stock` and the audit
 * trail can never disagree.
 *
 * @param {'RESTOCK'|'ADJUSTMENT'|'EXPIRY_REMOVAL'} changeType
 * @param {number} quantityDelta  +ve to add stock, -ve to remove
 */
export const applyStockChange = async ({ medicineId, changeType, quantityDelta, note, userId }) => {
  const delta = Number(quantityDelta);
  if (!Number.isInteger(delta) || delta === 0) {
    throw ApiError.badRequest('Quantity must be a non-zero whole number');
  }

  return withTransaction(async (conn) => {
    const medicine = await medicineModel.findByIdForUpdate(medicineId, conn);
    if (!medicine) throw ApiError.notFound('Medicine not found');

    const stockAfter = medicine.stock + delta;
    if (stockAfter < 0) {
      throw ApiError.badRequest(
        `Cannot remove ${Math.abs(delta)} units — only ${medicine.stock} in stock`
      );
    }

    await medicineModel.applyStockDelta(medicineId, delta, conn);
    await inventoryModel.insertLog(
      {
        medicineId,
        changeType,
        quantityDelta: delta,
        stockAfter,
        performedBy: userId,
        note: note || null,
      },
      conn
    );

    return { medicineId: Number(medicineId), previousStock: medicine.stock, stock: stockAfter };
  });
};

export const listHistory = async (query) => {
  const { page, limit, offset } = parsePagination(query);
  const { rows, total } = await inventoryModel.findLogs({
    medicineId: query.medicineId ? Number(query.medicineId) : null,
    changeType: query.changeType || null,
    limit,
    offset,
  });
  return { rows, meta: { page, limit, total } };
};

export const getAlerts = async () => {
  const counts = await inventoryModel.getAlertCounts();

  const sort = { column: 'stock', direction: 'ASC' };
  const [low, expired] = await Promise.all([
    medicineModel.findAll({ status: 'low', sort, limit: 50, offset: 0 }),
    medicineModel.findAll({ status: 'expired', sort: { column: 'expiry_date', direction: 'ASC' }, limit: 50, offset: 0 }),
  ]);

  return { counts, lowStock: low.rows, expired: expired.rows };
};
