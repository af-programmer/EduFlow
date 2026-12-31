require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const { pool } = require('../src/config/db');
const { runMigrations } = require('../src/config/migrations');

async function main() {
  const conn = await pool.getConnection();
  try {
    const applied = await runMigrations(conn);
    console.log(applied.length ? `✅ Applied: ${applied.join(', ')}` : '✅ Database is up to date.');
  } finally {
    conn.release();
    await pool.end();
  }
}

main().catch((err) => {
  console.error('❌ Migration failed:', err.message);
  process.exit(1);
});
