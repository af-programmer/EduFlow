const mysql = require('mysql2/promise');
const path = require('path');
const fs = require('fs');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const DB_NAME = process.env.DB_NAME || 'eduflow';
const DB_DIR = path.join(__dirname, '../database');

async function initDatabase() {
  const rootConn = await mysql.createConnection({
    host: process.env.DB_HOST,
    port: parseInt(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
  });

  console.log('✅ Connected to MySQL.');

  await rootConn.query(`DROP DATABASE IF EXISTS \`${DB_NAME}\``);
  await rootConn.query(`CREATE DATABASE \`${DB_NAME}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
  console.log(`✅ Database '${DB_NAME}' created fresh.`);
  await rootConn.end();

  const conn = await mysql.createConnection({
    host: process.env.DB_HOST,
    port: parseInt(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: DB_NAME,
    multipleStatements: true,
  });

  console.log('Running schema...');
  const schemaSql = fs.readFileSync(path.join(DB_DIR, 'schema.sql'), 'utf8')
    .replace(/^CREATE\s+DATABASE\b.*?;\n?/gim, '')
    .replace(/^USE\s+\S+\s*;\n?/gim, '');
  const stmts = schemaSql.split(';').map(s => s.trim()).filter(s => s.length > 0);
  for (const stmt of stmts) {
    await conn.query(stmt);
  }
  console.log('✅ Schema applied.');

  console.log('Running seed data...');
  const seed = fs.readFileSync(path.join(DB_DIR, 'seed_full.sql'), 'utf8')
    .replace(/^USE\s+\S+\s*;\n?/gim, '');
  await conn.query(seed);
  console.log('✅ Seed data applied.');

  await conn.end();
  console.log('\n🎉 Database ready! Login with the accounts defined in seed_full.sql');
  console.log('\nRun: npm run dev\n');
}

initDatabase().catch((err) => {
  console.error('❌ Initialization failed:', err.message);
  if (process.env.NODE_ENV !== 'production') console.error(err.stack);
  process.exit(1);
});
