const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { createTestDatabase, dropTestDatabase, runMigrations } = require('./helpers');

let conn;
before(async () => { conn = await createTestDatabase(); });
after(() => dropTestDatabase(conn));

test('a new database gets every migration, and only once', async () => {
  const files = fs.readdirSync(path.join(__dirname, '../../database/migrations')).sort();
  assert.deepEqual(await runMigrations(conn), files);
  assert.deepEqual(await runMigrations(conn), []);
});

test('a database from before migrations keeps its data and skips the baseline', async () => {
  await conn.query("INSERT INTO roles (name) VALUES ('kept')");
  await conn.query('DROP TABLE schema_migrations, audit_logs');

  const applied = await runMigrations(conn);

  assert.ok(!applied.includes('001_initial_schema.sql'));
  assert.ok(applied.includes('002_audit_logs.sql'));
  const [rows] = await conn.query("SELECT 1 FROM roles WHERE name = 'kept'");
  assert.equal(rows.length, 1);
});
