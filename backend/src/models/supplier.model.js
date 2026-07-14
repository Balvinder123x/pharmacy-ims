import { pool } from '../config/db.js';

export const findAll = async ({ search, offset, limit, sort }) => {
  const where = [];
  const params = [];

  if (search) {
    where.push('(s.name LIKE ? OR s.contact_person LIKE ? OR s.email LIKE ?)');
    params.push(`%${search}%`, `%${search}%`, `%${search}%`);
  }
  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

  const [rows] = await pool.query(
    `SELECT s.*, COUNT(m.id) AS medicine_count
     FROM suppliers s
     LEFT JOIN medicines m ON m.supplier_id = s.id
     ${whereSql}
     GROUP BY s.id
     ORDER BY s.${sort.column} ${sort.direction}
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  const [[{ total }]] = await pool.query(
    `SELECT COUNT(*) AS total FROM suppliers s ${whereSql}`,
    params
  );

  return { rows, total };
};

export const findById = async (id) => {
  const [rows] = await pool.query('SELECT * FROM suppliers WHERE id = ?', [id]);
  return rows[0] || null;
};

/** Medicines supplied + how many units of each have actually been sold. */
export const findPurchaseHistory = async (supplierId) => {
  const [rows] = await pool.query(
    `SELECT m.id, m.name, m.batch_number, m.price, m.stock, m.expiry_date,
            COALESCE(SUM(oi.quantity), 0)  AS units_sold,
            COALESCE(SUM(oi.subtotal), 0)  AS revenue
     FROM medicines m
     LEFT JOIN order_items oi ON oi.medicine_id = m.id
     LEFT JOIN orders o       ON o.id = oi.order_id AND o.status <> 'CANCELLED'
     WHERE m.supplier_id = ?
     GROUP BY m.id
     ORDER BY revenue DESC`,
    [supplierId]
  );
  return rows;
};

export const insert = async (data) => {
  const [result] = await pool.query(
    `INSERT INTO suppliers (name, contact_person, email, phone, address)
     VALUES (?, ?, ?, ?, ?)`,
    [data.name, data.contactPerson || null, data.email || null, data.phone || null, data.address || null]
  );
  return result.insertId;
};

export const update = async (id, data) => {
  const [result] = await pool.query(
    `UPDATE suppliers
     SET name = ?, contact_person = ?, email = ?, phone = ?, address = ?
     WHERE id = ?`,
    [data.name, data.contactPerson || null, data.email || null, data.phone || null, data.address || null, id]
  );
  return result.affectedRows;
};

export const remove = async (id) => {
  const [result] = await pool.query('DELETE FROM suppliers WHERE id = ?', [id]);
  return result.affectedRows;
};
