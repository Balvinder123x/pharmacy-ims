import * as inventoryService from '../services/inventory.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ok, paginated } from '../utils/apiResponse.js';
import { CHANGE_TYPE } from '../config/constants.js';

/** Adds units to stock. */
export const restock = asyncHandler(async (req, res) => {
  const result = await inventoryService.applyStockChange({
    medicineId: req.params.id,
    changeType: CHANGE_TYPE.RESTOCK,
    quantityDelta: Math.abs(Number(req.body.quantity)),
    note: req.body.note,
    userId: req.user.id,
  });
  ok(res, result, `Stock updated to ${result.stock}`);
});

/** Manual correction: quantity may be positive or negative. */
export const adjust = asyncHandler(async (req, res) => {
  const result = await inventoryService.applyStockChange({
    medicineId: req.params.id,
    changeType: CHANGE_TYPE.ADJUSTMENT,
    quantityDelta: Number(req.body.quantity),
    note: req.body.note,
    userId: req.user.id,
  });
  ok(res, result, `Stock updated to ${result.stock}`);
});

/** Writes off expired units. */
export const discardExpired = asyncHandler(async (req, res) => {
  const result = await inventoryService.applyStockChange({
    medicineId: req.params.id,
    changeType: CHANGE_TYPE.EXPIRY_REMOVAL,
    quantityDelta: -Math.abs(Number(req.body.quantity)),
    note: req.body.note || 'Expired stock written off',
    userId: req.user.id,
  });
  ok(res, result, `Stock updated to ${result.stock}`);
});

export const history = asyncHandler(async (req, res) => {
  const { rows, meta } = await inventoryService.listHistory(req.query);
  paginated(res, rows, meta);
});

export const alerts = asyncHandler(async (req, res) => {
  ok(res, await inventoryService.getAlerts());
});
