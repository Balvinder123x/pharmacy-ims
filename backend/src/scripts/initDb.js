/**
 * Creates the database, applies schema.sql, then seeds it.
 * Usage: npm run db:init
 */
import fs from 'fs/promises';
import path from 'path';
import mysql from 'mysql2/promise';
import bcrypt from 'bcryptjs';
import { env } from '../config/env.js';

const SEED_PASSWORD = 'Password@123';

const run = async () => {
  const connection = await mysql.createConnection({
    host: env.db.host,
    port: env.db.port,
    user: env.db.user,
    password: env.db.password,
    multipleStatements: true, // only ever used here, for trusted local .sql files
  });

  console.log(`Creating database "${env.db.database}" if it does not exist...`);
  await connection.query(`CREATE DATABASE IF NOT EXISTS \`${env.db.database}\``);
  await connection.changeUser({ database: env.db.database });

  const schema = await fs.readFile(path.resolve('sql/schema.sql'), 'utf8');
  console.log('Applying schema...');
  await connection.query(schema);

  const hash = await bcrypt.hash(SEED_PASSWORD, 10);
  const seed = (await fs.readFile(path.resolve('sql/seed.sql'), 'utf8')).replaceAll('__SEED_HASH__', hash);
  console.log('Seeding demo data...');
  await connection.query(seed);

  await connection.end();

  console.log('\nDone. Demo accounts (password for all: %s)', SEED_PASSWORD);
  console.log('  admin@pharma.com       ADMIN');
  console.log('  pharmacist@pharma.com  PHARMACIST');
  console.log('  customer@pharma.com    CUSTOMER');
};

run().catch((error) => {
  console.error('Database init failed:', error.message);
  process.exit(1);
});
