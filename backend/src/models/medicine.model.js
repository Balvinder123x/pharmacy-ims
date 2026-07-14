import { pool } from '../config/db.js';

/** Columns a client is allowed to sort by. Anything else is rejected. */
export const SORTABLE_COLUMNS = ['name', 'price', 'stock', 'expiry_date', 'created_at'];

const BASE_SELECT = `
  SELECT m.id, m.name, m.manufacturer, m.batch_number, m.price, m.stock,
         m.low_stock_threshold, m.expiry_date, m.image_url,
         m.category_id, c.name AS category_name,
         m.supplier_id, s.name AS supplier_name,
         (m.expiry_date < CURDATE())                AS is_expired,
         (m.stock <= m.low_stock_threshold)         AS is_low_stock
  FROM medicines m
  JOIN categories c ON c.id = m.category_id
  LEFT JOIN suppliers s ON s.id = m.supplier_id
`;

/**
 * @param {object} options
 * @param {string} [options.search]     name / manufacturer / batch
 * @param {number} [options.categoryId]
 * @param {number} [options.supplierId]
 * @param {'low'|'expired'|'expiring'|'in_stock'} [options.status]
 */
export const findAll = async ({ search, categoryId, supplierId, status, sort, limit, offset }) => {
  const where = [];
  const params = [];

  if (search) {
    where.push('(m.name LIKE ? OR m.manufacturer LIKE ? OR m.batch_number LIKE ?)');
    params.push(`%${search}%`, `%${search}%`, `%${search}%`);
  }
  if (categoryId) {
    where.push('m.category_id = ?');
    params.push(categoryId);
  }
  if (supplierId) {
    where.push('m.supplier_id = ?');
    params.push(supplierId);
  }
  if (status === 'low')      where.push('m.stock <= m.low_stock_threshold');
  if (status === 'expired')  where.push('m.expiry_date < CURDATE()');
  if (status === 'expiring') where.push('m.expiry_date BETWEEN CURDATE() AND DATE_ADD(CURDATE(), INTERVAL 90 DAY)');
  if (status === 'in_stock') where.push('m.stock > 0 AND m.expiry_date >= CURDATE()');

  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

  const [rows] = await pool.query(
    `${BASE_SELECT} ${whereSql}
     ORDER BY m.${sort.column} ${sort.direction}
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  const [[{ total }]] = await pool.query(
    `SELECT COUNT(*) AS total FROM medicines m ${whereSql}`,
    params
  );

  return { rows, total };
};

export const findById = async (id) => {
  const [rows] = await pool.query(`${BASE_SELECT} WHERE m.id = ?`, [id]);
  return rows[0] || null;
};

/** Locks the row for the duration of the transaction (used when placing orders). */
export const findByIdForUpdate = async (id, conn) => {
  const [rows] = await conn.query(
    'SELECT id, name, price, stock, expiry_date FROM medicines WHERE id = ? FOR UPDATE',
    [id]
  );
  return rows[0] || null;
};

export const insert = async (data) => {
  const [result] = await pool.query(
    `INSERT INTO medicines
      (name, manufacturer, batch_number, category_id, supplier_id,
       price, stock, low_stock_threshold, expiry_date, image_url)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      data.name,
      data.manufacturer || null,
      data.batchNumber,
      data.categoryId,
      data.supplierId || null,
      data.price,
      data.stock,
      data.lowStockThreshold,
      data.expiryDate,
      data.imageUrl || null,
    ]
  );
  return result.insertId;
};

export const update = async (id, data) => {
  const [result] = await pool.query(
    `UPDATE medicines
     SET name = ?, manufacturer = ?, batch_number = ?, category_id = ?,
         supplier_id = ?, price = ?, low_stock_threshold = ?, expiry_date = ?,
         image_url = COALESCE(?, image_url)
     WHERE id = ?`,
    [
      data.name,
      data.manufacturer || null,
      data.batchNumber,
      data.categoryId,
      data.supplierId || null,
      data.price,
      data.lowStockThreshold,
      data.expiryDate,
      data.imageUrl || null,
      id,
    ]
  );
  return result.affectedRows;
};

/** Stock is only ever changed through the inventory service, never here directly. */
export const applyStockDelta = async (id, delta, conn = pool) => {
  const [result] = await conn.query(
    'UPDATE medicines SET stock = stock + ? WHERE id = ?',
    [delta, id]
  );
  return result.affectedRows;
};

export const remove = async (id) => {
  const [result] = await pool.query('DELETE FROM medicines WHERE id = ?', [id]);
  return result.affectedRows;
};
