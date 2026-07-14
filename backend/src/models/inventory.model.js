import { pool } from '../config/db.js';

export const insertLog = async (log, conn = pool) => {
  const [result] = await conn.query(
    `INSERT INTO inventory_logs
      (medicine_id, change_type, quantity_delta, stock_after, performed_by, order_id, note)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      log.medicineId,
      log.changeType,
      log.quantityDelta,
      log.stockAfter,
      log.performedBy || null,
      log.orderId || null,
      log.note || null,
    ]
  );
  return result.insertId;
};

export const findLogs = async ({ medicineId, changeType, limit, offset }) => {
  const where = [];
  const params = [];

  if (medicineId) {
    where.push('l.medicine_id = ?');
    params.push(medicineId);
  }
  if (changeType) {
    where.push('l.change_type = ?');
    params.push(changeType);
  }
  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

  const [rows] = await pool.query(
    `SELECT l.id, l.change_type, l.quantity_delta, l.stock_after, l.note,
            l.created_at, l.order_id,
            m.id AS medicine_id, m.name AS medicine_name, m.batch_number,
            u.name AS performed_by_name
     FROM inventory_logs l
     JOIN medicines m ON m.id = l.medicine_id
     LEFT JOIN users u ON u.id = l.performed_by
     ${whereSql}
     ORDER BY l.created_at DESC, l.id DESC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  const [[{ total }]] = await pool.query(
    `SELECT COUNT(*) AS total FROM inventory_logs l ${whereSql}`,
    params
  );

  return { rows, total };
};

/** Everything the Inventory page needs about alert counts, in one round-trip. */
export const getAlertCounts = async () => {
  const [[row]] = await pool.query(
    `SELECT
       SUM(stock <= low_stock_threshold AND expiry_date >= CURDATE()) AS low_stock,
       SUM(stock = 0)                                                 AS out_of_stock,
       SUM(expiry_date < CURDATE())                                   AS expired,
       SUM(expiry_date BETWEEN CURDATE() AND DATE_ADD(CURDATE(), INTERVAL 90 DAY)) AS expiring_soon
     FROM medicines`
  );
  return {
    lowStock: Number(row.low_stock) || 0,
    outOfStock: Number(row.out_of_stock) || 0,
    expired: Number(row.expired) || 0,
    expiringSoon: Number(row.expiring_soon) || 0,
  };
};
