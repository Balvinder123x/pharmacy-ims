import mysql from 'mysql2/promise';
import { env } from './env.js';

/**
 * A pool keeps a set of reusable connections. It lets concurrent requests run
 * in parallel and transparently replaces connections that the server drops.
 */
export const pool = mysql.createPool({
  host: env.db.host,
  port: env.db.port,
  user: env.db.user,
  password: env.db.password,
  database: env.db.database,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  decimalNumbers: true, // return DECIMAL as JS number instead of string
});

/**
 * Runs `work` inside a single transaction on a dedicated connection.
 * Commits on success, rolls back on any thrown error, always releases.
 *
 * @param {(conn: import('mysql2/promise').PoolConnection) => Promise<any>} work
 */
export const withTransaction = async (work) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const result = await work(conn);
    await conn.commit();
    return result;
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
};

export const pingDatabase = () => pool.query('SELECT 1');
