const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { createTestDatabase, dropTestDatabase, runMigrations } = require('./helpers');
const Joi = require('joi');
const { validate } = require('../src/middleware/validate.middleware');
const { visualRuns, isolate } = require('../src/utils/pdfRtl');

let conn;
before(async () => { conn = await createTestDatabase(); await runMigrations(conn); });
after(() => dropTestDatabase(conn));

test('built-in English data becomes Hebrew, a school\'s own names do not change', async () => {
  await conn.query("INSERT INTO subjects (name) VALUES ('Mathematics'), ('Robotics'), ('History'), ('היסטוריה')");
  await conn.query("INSERT INTO grade_levels (code, label) VALUES ('9','9th Grade'), ('10','My tenth')");
  await conn.query("INSERT INTO quotes (role, text) VALUES ('secretary','Where there is order, there is room to grow.')");
  await conn.query("DELETE FROM schema_migrations WHERE name = '003_hebrew_data.sql'");

  assert.deepEqual(await runMigrations(conn), ['003_hebrew_data.sql']);

  const [subjects] = await conn.query('SELECT name FROM subjects ORDER BY id');
  assert.deepEqual(subjects.map((s) => s.name), ['מתמטיקה', 'Robotics', 'History', 'היסטוריה']);
  const [levels] = await conn.query('SELECT label FROM grade_levels ORDER BY id');
  assert.deepEqual(levels.map((l) => l.label), ['כיתה ט׳', 'My tenth']);
  const [[quote]] = await conn.query('SELECT text FROM quotes');
  assert.equal(quote.text, 'במקום שיש בו סדר, יש מקום לצמוח.');
});

test('validation errors are in Hebrew and name the field', () => {
  const schema = Joi.object({ email: Joi.string().email().required(), password: Joi.string().min(8).required() });
  validate(schema)({ body: { email: 'x', password: '123' } }, {}, (err) => {
    assert.equal(err.message, 'אימייל: כתובת האימייל אינה תקינה, סיסמה: נדרשים לפחות 8 תווים');
  });
});

test('mixed text is ordered right to left with numbers kept intact', () => {
  assert.deepEqual(visualRuns('כיתה 12 (ב)').map((r) => r.text), ['(', 'ב', ') 12 ', 'כיתה']);
  assert.deepEqual(visualRuns(`${isolate('9A (26)')}, ${isolate('ט2 (27)')}`).map((r) => r.text).join(''), '(27) 2ט ,9A (26)');
});
