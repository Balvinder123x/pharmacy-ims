import * as orderService from '../services/order.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ok, created, paginated } from '../utils/apiResponse.js';

export const list = asyncHandler(async (req, res) => {
  const { rows, meta } = await orderService.listOrders(req.query, req.user);
  paginated(res, rows, meta);
});

export const getOne = asyncHandler(async (req, res) => {
  ok(res, await orderService.getOrder(req.params.id, req.user));
});

export const create = asyncHandler(async (req, res) => {
  const order = await orderService.placeOrder({ userId: req.user.id, items: req.body.items });
  created(res, order, `Order #${order.id} placed`);
});

export const updateStatus = asyncHandler(async (req, res) => {
  const order = await orderService.updateOrderStatus(req.params.id, req.body.status, req.user.id);
  ok(res, order, `Order marked ${req.body.status.toLowerCase()}`);
});

export const invoice = asyncHandler(async (req, res) => {
  ok(res, await orderService.getInvoice(req.params.id, req.user));
});
