const fs = require('fs');
const path = require('path');

const MIGRATIONS_DIR = path.join(__dirname, '../../../database/migrations');
const BASELINE = '001_initial_schema.sql';

function readStatements(file) {
  return fs.readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8')
    .replace(/^\s*--.*$/gm, '')
    .replace(/^CREATE\s+DATABASE\b.*?;/gim, '')
    .replace(/^USE\s+\S+\s*;/gim, '')
    .split(';')
    .map((s) => s.trim())
    .filter(Boolean);
}

async function tableExists(conn, name) {
  const [rows] = await conn.query(
    'SELECT 1 FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ?',
    [name]
  );
  return rows.length > 0;
}

// Databases created before migrations existed may lack the tables and the column
// that were added to the schema shortly before it became the baseline.
async function completeLegacySchema(conn) {
  for (const statement of readStatements(BASELINE)) {
    if (/^CREATE TABLE IF NOT EXISTS\b/i.test(statement)) await conn.query(statement);
  }
  const [columns] = await conn.query("SHOW COLUMNS FROM students LIKE 'graduation_year'");
  if (!columns.length) {
    await conn.query('ALTER TABLE students ADD COLUMN graduation_year INT DEFAULT NULL AFTER is_active');
  }
}

// Applies every migration that has not run yet, in file-name order.
// A database created before migrations existed is recorded as being at the baseline.
async function runMigrations(conn) {
  const isLegacyDatabase = !(await tableExists(conn, 'schema_migrations')) && (await tableExists(conn, 'users'));

  await conn.query(
    `CREATE TABLE IF NOT EXISTS schema_migrations (
       name       VARCHAR(255) PRIMARY KEY,
       applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
     )`
  );
  if (isLegacyDatabase) {
    await completeLegacySchema(conn);
    await conn.query('INSERT IGNORE INTO schema_migrations (name) VALUES (?)', [BASELINE]);
  }

  const [rows] = await conn.query('SELECT name FROM schema_migrations');
  const applied = new Set(rows.map((r) => r.name));
  const pending = fs.readdirSync(MIGRATIONS_DIR)
    .filter((f) => f.endsWith('.sql') && !applied.has(f))
    .sort();

  for (const file of pending) {
    for (const statement of readStatements(file)) await conn.query(statement);
    await conn.query('INSERT INTO schema_migrations (name) VALUES (?)', [file]);
  }
  return pending;
}

module.exports = { runMigrations, readStatements };
