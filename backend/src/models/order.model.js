import { pool } from '../config/db.js';

export const SORTABLE_COLUMNS = ['order_date', 'total_amount', 'status', 'id'];

const BASE_SELECT = `
  SELECT o.id, o.order_date, o.total_amount, o.status,
         o.customer_id, u.name AS customer_name, u.email AS customer_email,
         c.phone AS customer_phone, c.address AS customer_address,
         COUNT(oi.id) AS item_count
  FROM orders o
  JOIN customers c ON c.id = o.customer_id
  JOIN users u     ON u.id = c.user_id
  LEFT JOIN order_items oi ON oi.order_id = o.id
`;

export const findAll = async ({ customerId, status, search, sort, limit, offset }) => {
  const where = [];
  const params = [];

  if (customerId) {
    where.push('o.customer_id = ?');
    params.push(customerId);
  }
  if (status) {
    where.push('o.status = ?');
    params.push(status);
  }
  if (search) {
    where.push('(u.name LIKE ? OR u.email LIKE ? OR o.id = ?)');
    params.push(`%${search}%`, `%${search}%`, Number(search) || 0);
  }
  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

  const [rows] = await pool.query(
    `${BASE_SELECT} ${whereSql}
     GROUP BY o.id
     ORDER BY o.${sort.column} ${sort.direction}
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  const [[{ total }]] = await pool.query(
    `SELECT COUNT(DISTINCT o.id) AS total
     FROM orders o
     JOIN customers c ON c.id = o.customer_id
     JOIN users u ON u.id = c.user_id
     ${whereSql}`,
    params
  );

  return { rows, total };
};

export const findById = async (id) => {
  const [rows] = await pool.query(`${BASE_SELECT} WHERE o.id = ? GROUP BY o.id`, [id]);
  return rows[0] || null;
};

export const findItems = async (orderId) => {
  const [rows] = await pool.query(
    `SELECT oi.id, oi.medicine_id, oi.quantity, oi.unit_price, oi.subtotal,
            m.name AS medicine_name, m.batch_number, m.manufacturer
     FROM order_items oi
     JOIN medicines m ON m.id = oi.medicine_id
     WHERE oi.order_id = ?
     ORDER BY oi.id`,
    [orderId]
  );
  return rows;
};

export const insertOrder = async ({ customerId }, conn) => {
  const [result] = await conn.query(
    'INSERT INTO orders (customer_id, total_amount, status) VALUES (?, 0, ?)',
    [customerId, 'PENDING']
  );
  return result.insertId;
};

export const insertItem = async ({ orderId, medicineId, quantity, unitPrice }, conn) => {
  await conn.query(
    'INSERT INTO order_items (order_id, medicine_id, quantity, unit_price) VALUES (?, ?, ?, ?)',
    [orderId, medicineId, quantity, unitPrice]
  );
};

/** Derives the total from the items so the two can never drift apart. */
export const recalculateTotal = async (orderId, conn) => {
  await conn.query(
    `UPDATE orders o
     SET o.total_amount = (
       SELECT COALESCE(SUM(subtotal), 0) FROM order_items WHERE order_id = ?
     )
     WHERE o.id = ?`,
    [orderId, orderId]
  );
};

export const updateStatus = async (id, status, conn = pool) => {
  const [result] = await conn.query('UPDATE orders SET status = ? WHERE id = ?', [status, id]);
  return result.affectedRows;
};

export const findByIdForUpdate = async (id, conn) => {
  const [rows] = await conn.query('SELECT * FROM orders WHERE id = ? FOR UPDATE', [id]);
  return rows[0] || null;
};
