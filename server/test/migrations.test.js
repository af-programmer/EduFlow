const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { createTestDatabase, dropTestDatabase, runMigrations } = require('./helpers');
const { readStatements } = require('../src/config/migrations');

const FILES = fs.readdirSync(path.join(__dirname, '../../database/migrations')).sort();
let conn;
before(async () => { conn = await createTestDatabase(); });
after(() => dropTestDatabase(conn));

const query = async (sql) => (await conn.query(sql))[0];

test('a new database gets every migration, and only once', async () => {
  assert.deepEqual(await runMigrations(conn), FILES);
  assert.deepEqual(await runMigrations(conn), []);
  assert.equal((await query("SELECT * FROM school_years WHERE status = 'active'")).length, 1);
});

test('a database from before migrations keeps its data and skips the baseline', async () => {
  await dropTestDatabase(conn);
  conn = await createTestDatabase();
  for (const statement of readStatements(FILES[0])) await conn.query(statement);
  await conn.query("INSERT INTO roles (id, name) VALUES (1,'admin')");
  await conn.query("INSERT INTO grade_levels (id, code, label) VALUES (1,'11','11'),(2,'12','12')");
  await conn.query(`INSERT INTO classes (id, name, grade_level_id, academic_year, is_active) VALUES
    (1,'12A',2,'2025-2026',TRUE), (2,'__graduated__2',2,'2024-2025',FALSE)`);
  await conn.query("INSERT INTO students (id, name, class_id, phone_home, is_active, graduation_year) VALUES (1,'S',1,'1',TRUE,NULL),(2,'G',2,'1',FALSE,2025)");
  await conn.query("INSERT INTO subjects (id, name) VALUES (1,'Math')");
  await conn.query("INSERT INTO exam_types (id, code, label) VALUES (1,'test','Test')");
  await conn.query("INSERT INTO grades (student_id, subject_id, exam_type_id, grade, date) VALUES (1,1,1,90,'2025-11-01')");

  assert.deepEqual(await runMigrations(conn), FILES.slice(1));

  const classes = await query('SELECT c.id, y.start_year, y.status FROM classes c JOIN school_years y ON y.id = c.school_year_id ORDER BY c.id');
  assert.deepEqual(classes.map((c) => [c.start_year, c.status]), [[2025, 'active'], [2024, 'closed']]);
  assert.equal((await query("SELECT 1 FROM grades g JOIN school_years y ON y.id = g.school_year_id WHERE y.status = 'active'")).length, 1);
  assert.equal((await query('SELECT 1 FROM students')).length, 2);
});

test('a database that predates the archive, OTP and graduation fields is completed first', async () => {
  await dropTestDatabase(conn);
  conn = await createTestDatabase();
  for (const statement of readStatements(FILES[0])) await conn.query(statement);
  await conn.query('DROP TABLE grade_archives, admin_otps');
  await conn.query('ALTER TABLE students DROP COLUMN graduation_year');

  assert.deepEqual(await runMigrations(conn), FILES.slice(1));

  await query('SELECT 1 FROM grade_archives');
  await query('SELECT 1 FROM admin_otps');
  await query('SELECT graduation_year FROM students');
});
