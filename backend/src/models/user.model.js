import { pool } from '../config/db.js';

const SELECT_USER = `
  SELECT u.id, u.name, u.email, u.password_hash, u.is_active, u.created_at,
         r.name AS role
  FROM users u
  JOIN roles r ON r.id = u.role_id
`;

export const findByEmail = async (email) => {
  const [rows] = await pool.query(`${SELECT_USER} WHERE u.email = ?`, [email]);
  return rows[0] || null;
};

export const findById = async (id) => {
  const [rows] = await pool.query(`${SELECT_USER} WHERE u.id = ?`, [id]);
  return rows[0] || null;
};

export const findRoleIdByName = async (roleName, conn = pool) => {
  const [rows] = await conn.query('SELECT id FROM roles WHERE name = ?', [roleName]);
  return rows[0]?.id || null;
};

export const insertUser = async ({ name, email, passwordHash, roleId }, conn = pool) => {
  const [result] = await conn.query(
    'INSERT INTO users (name, email, password_hash, role_id) VALUES (?, ?, ?, ?)',
    [name, email, passwordHash, roleId]
  );
  return result.insertId;
};

export const insertCustomerProfile = async ({ userId, phone, address }, conn = pool) => {
  const [result] = await conn.query(
    'INSERT INTO customers (user_id, phone, address) VALUES (?, ?, ?)',
    [userId, phone || null, address || null]
  );
  return result.insertId;
};

export const findCustomerByUserId = async (userId) => {
  const [rows] = await pool.query(
    `SELECT c.id, c.user_id, c.phone, c.address, u.name, u.email
     FROM customers c JOIN users u ON u.id = c.user_id
     WHERE c.user_id = ?`,
    [userId]
  );
  return rows[0] || null;
};

export const countCustomers = async () => {
  const [rows] = await pool.query('SELECT COUNT(*) AS total FROM customers');
  return rows[0].total;
};
