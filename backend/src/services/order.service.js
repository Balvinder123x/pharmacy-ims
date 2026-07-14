import * as orderModel from '../models/order.model.js';
import * as medicineModel from '../models/medicine.model.js';
import * as inventoryModel from '../models/inventory.model.js';
import * as userModel from '../models/user.model.js';
import { withTransaction } from '../config/db.js';
import { ApiError } from '../utils/ApiError.js';
import { parsePagination, parseSort } from '../utils/pagination.js';
import { ROLES, ORDER_STATUS, CHANGE_TYPE } from '../config/constants.js';

/**
 * Places an order atomically.
 *
 * Why a transaction with SELECT ... FOR UPDATE:
 *   Two customers buying the last unit at the same time would both read
 *   `stock = 1`, both pass the check, and both decrement — leaving stock at -1.
 *   Locking each medicine row forces the second transaction to wait until the
 *   first commits, so it sees the true remaining stock.
 *
 * Either the order, all its items, all stock decrements and all audit rows are
 * written, or none of them are.
 */
export const placeOrder = async ({ userId, items }) => {
  if (!Array.isArray(items) || items.length === 0) {
    throw ApiError.badRequest('Your cart is empty');
  }

  const customer = await userModel.findCustomerByUserId(userId);
  if (!customer) throw ApiError.forbidden('Only customer accounts can place orders');

  // Merge duplicate lines so a medicine appears at most once per order.
  const merged = new Map();
  for (const item of items) {
    const medicineId = Number(item.medicineId);
    const quantity = Number(item.quantity);
    if (!medicineId || !Number.isInteger(quantity) || quantity <= 0) {
      throw ApiError.badRequest('Every cart line needs a medicine and a positive quantity');
    }
    merged.set(medicineId, (merged.get(medicineId) || 0) + quantity);
  }

  // Deterministic lock order (ascending id) avoids deadlocks between concurrent orders.
  const lines = [...merged.entries()]
    .map(([medicineId, quantity]) => ({ medicineId, quantity }))
    .sort((a, b) => a.medicineId - b.medicineId);

  const orderId = await withTransaction(async (conn) => {
    const newOrderId = await orderModel.insertOrder({ customerId: customer.id }, conn);

    for (const line of lines) {
      const medicine = await medicineModel.findByIdForUpdate(line.medicineId, conn);
      if (!medicine) throw ApiError.notFound(`Medicine ${line.medicineId} no longer exists`);

      if (new Date(medicine.expiry_date) < new Date(new Date().toDateString())) {
        throw ApiError.badRequest(`${medicine.name} has expired and cannot be sold`);
      }
      if (medicine.stock < line.quantity) {
        throw ApiError.badRequest(
          `${medicine.name} has only ${medicine.stock} units left (you asked for ${line.quantity})`
        );
      }

      await orderModel.insertItem(
        {
          orderId: newOrderId,
          medicineId: line.medicineId,
          quantity: line.quantity,
          unitPrice: medicine.price, // snapshot: later price changes must not rewrite history
        },
        conn
      );

      await medicineModel.applyStockDelta(line.medicineId, -line.quantity, conn);
      await inventoryModel.insertLog(
        {
          medicineId: line.medicineId,
          changeType: CHANGE_TYPE.SALE,
          quantityDelta: -line.quantity,
          stockAfter: medicine.stock - line.quantity,
          performedBy: userId,
          orderId: newOrderId,
          note: `Sold via order #${newOrderId}`,
        },
        conn
      );
    }

    await orderModel.recalculateTotal(newOrderId, conn);
    return newOrderId;
  });

  return getOrder(orderId, { id: userId, role: ROLES.CUSTOMER });
};

export const listOrders = async (query, currentUser) => {
  const { page, limit, offset } = parsePagination(query);
  const sort = parseSort(query, orderModel.SORTABLE_COLUMNS, 'order_date');

  // A customer may only ever see their own orders, whatever the query string says.
  let customerId = null;
  if (currentUser.role === ROLES.CUSTOMER) {
    const customer = await userModel.findCustomerByUserId(currentUser.id);
    if (!customer) return { rows: [], meta: { page, limit, total: 0 } };
    customerId = customer.id;
  } else if (query.customerId) {
    customerId = Number(query.customerId);
  }

  const { rows, total } = await orderModel.findAll({
    customerId,
    status: query.status || null,
    search: query.search?.trim() || null,
    sort,
    limit,
    offset,
  });

  return { rows, meta: { page, limit, total } };
};

export const getOrder = async (id, currentUser) => {
  const order = await orderModel.findById(id);
  if (!order) throw ApiError.notFound('Order not found');

  if (currentUser.role === ROLES.CUSTOMER) {
    const customer = await userModel.findCustomerByUserId(currentUser.id);
    if (!customer || customer.id !== order.customer_id) {
      throw ApiError.forbidden('This order belongs to another customer');
    }
  }

  const items = await orderModel.findItems(id);
  return { ...order, items };
};

/**
 * Staff-only. Cancelling a PENDING order returns every unit to stock, again in
 * one transaction so a partial refund of stock is impossible.
 */
export const updateOrderStatus = async (id, status, userId) => {
  if (!Object.values(ORDER_STATUS).includes(status)) {
    throw ApiError.badRequest('Status must be PENDING, COMPLETED or CANCELLED');
  }

  await withTransaction(async (conn) => {
    const order = await orderModel.findByIdForUpdate(id, conn);
    if (!order) throw ApiError.notFound('Order not found');

    if (order.status === status) return;
    if (order.status === ORDER_STATUS.CANCELLED) {
      throw ApiError.badRequest('A cancelled order cannot be reopened');
    }

    if (status === ORDER_STATUS.CANCELLED) {
      const items = await orderModel.findItems(id);
      for (const item of items) {
        const medicine = await medicineModel.findByIdForUpdate(item.medicine_id, conn);
        await medicineModel.applyStockDelta(item.medicine_id, item.quantity, conn);
        await inventoryModel.insertLog(
          {
            medicineId: item.medicine_id,
            changeType: CHANGE_TYPE.ADJUSTMENT,
            quantityDelta: item.quantity,
            stockAfter: medicine.stock + item.quantity,
            performedBy: userId,
            orderId: Number(id),
            note: `Restocked after cancelling order #${id}`,
          },
          conn
        );
      }
    }

    await orderModel.updateStatus(id, status, conn);
  });

  return orderModel.findById(id);
};

/** Flat, print-friendly payload for the invoice view. */
export const getInvoice = async (id, currentUser) => {
  const order = await getOrder(id, currentUser);
  const subtotal = order.items.reduce((sum, item) => sum + Number(item.subtotal), 0);

  return {
    invoiceNumber: `INV-${String(order.id).padStart(6, '0')}`,
    issuedOn: order.order_date,
    status: order.status,
    customer: {
      name: order.customer_name,
      email: order.customer_email,
      phone: order.customer_phone,
      address: order.customer_address,
    },
    items: order.items,
    subtotal,
    total: Number(order.total_amount),
  };
};
