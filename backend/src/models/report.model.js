import { pool } from '../config/db.js';

/** ---------- Dashboard ---------- */

export const getSummary = async () => {
  const [[row]] = await pool.query(
    `SELECT
      (SELECT COUNT(*) FROM medicines)  AS total_medicines,
      (SELECT COUNT(*) FROM orders)     AS total_orders,
      (SELECT COUNT(*) FROM customers)  AS total_customers,
      (SELECT COALESCE(SUM(total_amount), 0) FROM orders WHERE status = 'COMPLETED') AS revenue,
      (SELECT COUNT(*) FROM medicines WHERE stock <= low_stock_threshold) AS low_stock,
      (SELECT COUNT(*) FROM medicines WHERE expiry_date < CURDATE())      AS expired,
      (SELECT COALESCE(SUM(price * stock), 0) FROM medicines)             AS stock_value`
  );
  return {
    totalMedicines: Number(row.total_medicines),
    totalOrders: Number(row.total_orders),
    totalCustomers: Number(row.total_customers),
    revenue: Number(row.revenue),
    lowStock: Number(row.low_stock),
    expired: Number(row.expired),
    stockValue: Number(row.stock_value),
  };
};

/** Sales grouped by month for the last 12 months. */
export const getMonthlySales = async () => {
  const [rows] = await pool.query(
    `SELECT DATE_FORMAT(order_date, '%Y-%m') AS month,
            COUNT(*)                          AS orders,
            COALESCE(SUM(total_amount), 0)    AS revenue
     FROM orders
     WHERE status <> 'CANCELLED'
       AND order_date >= DATE_SUB(CURDATE(), INTERVAL 12 MONTH)
     GROUP BY month
     ORDER BY month`
  );
  return rows.map((r) => ({ month: r.month, orders: Number(r.orders), revenue: Number(r.revenue) }));
};

/** How many medicines sit in each category (pie chart). */
export const getCategoryDistribution = async () => {
  const [rows] = await pool.query(
    `SELECT c.name AS category, COUNT(m.id) AS medicines,
            COALESCE(SUM(m.stock), 0) AS units
     FROM categories c
     LEFT JOIN medicines m ON m.category_id = c.id
     GROUP BY c.id
     HAVING medicines > 0
     ORDER BY medicines DESC`
  );
  return rows.map((r) => ({ category: r.category, medicines: Number(r.medicines), units: Number(r.units) }));
};

export const getTopSellingMedicines = async (limit = 5) => {
  const [rows] = await pool.query(
    `SELECT m.id, m.name,
            SUM(oi.quantity) AS units_sold,
            SUM(oi.subtotal) AS revenue
     FROM order_items oi
     JOIN orders o    ON o.id = oi.order_id AND o.status <> 'CANCELLED'
     JOIN medicines m ON m.id = oi.medicine_id
     GROUP BY m.id
     ORDER BY units_sold DESC
     LIMIT ?`,
    [limit]
  );
  return rows.map((r) => ({ id: r.id, name: r.name, unitsSold: Number(r.units_sold), revenue: Number(r.revenue) }));
};

/** ---------- Reports ---------- */

export const getSalesReport = async ({ startDate, endDate }) => {
  const [rows] = await pool.query(
    `SELECT o.id            AS order_id,
            o.order_date,
            o.status,
            u.name          AS customer,
            m.name          AS medicine,
            m.batch_number,
            oi.quantity,
            oi.unit_price,
            oi.subtotal
     FROM orders o
     JOIN customers c   ON c.id = o.customer_id
     JOIN users u       ON u.id = c.user_id
     JOIN order_items oi ON oi.order_id = o.id
     JOIN medicines m   ON m.id = oi.medicine_id
     WHERE DATE(o.order_date) BETWEEN ? AND ?
     ORDER BY o.order_date DESC, o.id DESC`,
    [startDate, endDate]
  );
  return rows;
};

export const getInventoryReport = async () => {
  const [rows] = await pool.query(
    `SELECT m.id, m.name AS medicine, m.batch_number, m.manufacturer,
            c.name AS category, COALESCE(s.name, '-') AS supplier,
            m.price, m.stock, m.low_stock_threshold, m.expiry_date,
            (m.price * m.stock) AS stock_value,
            CASE
              WHEN m.expiry_date < CURDATE()             THEN 'EXPIRED'
              WHEN m.stock = 0                            THEN 'OUT OF STOCK'
              WHEN m.stock <= m.low_stock_threshold       THEN 'LOW STOCK'
              ELSE 'OK'
            END AS status
     FROM medicines m
     JOIN categories c ON c.id = m.category_id
     LEFT JOIN suppliers s ON s.id = m.supplier_id
     ORDER BY m.name`
  );
  return rows;
};
