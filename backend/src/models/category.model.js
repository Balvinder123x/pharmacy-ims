import { pool } from '../config/db.js';

export const findAll = async () => {
  const [rows] = await pool.query(
    `SELECT c.id, c.name, c.description, COUNT(m.id) AS medicine_count
     FROM categories c
     LEFT JOIN medicines m ON m.category_id = c.id
     GROUP BY c.id
     ORDER BY c.name`
  );
  return rows;
};

export const insert = async ({ name, description }) => {
  const [result] = await pool.query(
    'INSERT INTO categories (name, description) VALUES (?, ?)',
    [name, description || null]
  );
  return result.insertId;
};

export const update = async (id, { name, description }) => {
  const [result] = await pool.query(
    'UPDATE categories SET name = ?, description = ? WHERE id = ?',
    [name, description || null, id]
  );
  return result.affectedRows;
};

export const remove = async (id) => {
  const [result] = await pool.query('DELETE FROM categories WHERE id = ?', [id]);
  return result.affectedRows;
};
