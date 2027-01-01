const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('http');
const bcrypt = require('bcryptjs');
const { createTestDatabase, dropTestDatabase, seed, runMigrations } = require('./helpers');

// No test sends mail: the code is caught here.
const mailer = require('../src/config/mailer');
let mailFails = false, sentCode = null;
mailer.sendOtpEmail = async (to, name, code) => {
  if (mailFails) throw new Error('Invalid login');
  sentCode = code;
};
const app = require('../src/app');
const { pool } = require('../src/config/db');
const { signToken } = require('../src/config/jwt');

const ADMIN = 1, SECRETARY = 2, A = 3, B = 4, SUSPENDED = 5, INACTIVE = 6, TOP = 7, DELETED = 8;
const PASSWORD = 'secret-pass';
const ROLLOVER = '/school-years/rollover';
let conn, server, baseUrl;

before(async () => {
  conn = await createTestDatabase();
  await runMigrations(conn);
  await seed(conn); // classes 9A (A, B) and 9B (B)
  await conn.query('UPDATE school_years SET start_year = 2026');
  await conn.query("INSERT INTO classes (id, name, grade_level_id, school_year_id) SELECT 3,'10A',2,id FROM school_years");
  await conn.query(`INSERT INTO users (id, name, email, role_id, is_suspended, is_active) VALUES
    (5,'Suspended','s@test.local',4,TRUE,TRUE), (6,'Inactive','i@test.local',3,FALSE,FALSE),
    (7,'Top','t@test.local',4,FALSE,TRUE), (8,'Deleted','d@test.local',3,FALSE,TRUE)`);
  await conn.query('UPDATE users SET role_id = 4 WHERE id = 3');
  await conn.query('INSERT INTO teacher_classes (teacher_id, class_id) VALUES (5,3),(6,3),(7,3),(8,3)');
  await conn.query('INSERT INTO teacher_homeroom_classes (teacher_id, class_id) VALUES (3,1),(5,3),(7,3)');
  await conn.query('INSERT INTO user_credentials (user_id, password_hash) VALUES (1, ?)', [bcrypt.hashSync(PASSWORD, 4)]);
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  baseUrl = `http://localhost:${server.address().port}/api`;
  await call('POST', ROLLOVER);
});

after(async () => {
  server.closeAllConnections();
  server.close();
  await pool.end();
  await dropTestDatabase(conn);
});

async function call(method, url, body, userId = ADMIN) {
  const res = await fetch(baseUrl + url, {
    method,
    headers: { Authorization: `Bearer ${signToken({ id: userId })}`, 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body),
  });
  return { status: res.status, ...(await res.json()) };
}
const query = async (sql) => (await conn.query(sql))[0];
const plan = async () => (await call('GET', ROLLOVER)).data.plan;
const row = async (name) => (await plan()).assignments.find((c) => c.name === name);
const ids = (list) => list.map((x) => x.id).sort();
const set = async (name, teacherId, kind, assigned, user = SECRETARY) =>
  call('PUT', `${ROLLOVER}/classes/${(await row(name)).class_id}/teachers/${teacherId}`, { kind, assigned }, user);
const roles = async () => Object.fromEntries((await query('SELECT u.id, r.name FROM users u JOIN roles r ON r.id = u.role_id')).map((u) => [u.id, u.name]));
const state = async () => JSON.stringify([
  await query('SELECT teacher_id, class_id FROM teacher_classes ORDER BY 1, 2'),
  await query('SELECT teacher_id, class_id FROM teacher_homeroom_classes ORDER BY 1, 2'),
  await roles(),
]);

test('teachers stay in their level, and suspended or inactive ones are not proposed', async () => {
  const tenth = await row('10A'); // made of 9A, whose teachers do not follow it
  assert.deepEqual([ids(tenth.class), ids(tenth.homeroom)], [[TOP, DELETED], [TOP]]);
  const { teachers, unplaced } = await plan();
  assert.deepEqual(ids(teachers), [A, B, TOP, DELETED]);
  assert.deepEqual(unplaced.map((u) => `${u.kind} ${u.teacher_id} ${u.class_name}`).sort(),
    ['class 3 9A', 'class 4 9A', 'class 4 9B', 'homeroom 3 9A']);
});

test('a class added to the lowest level gets its teachers, and a rename is followed', async () => {
  await call('POST', `${ROLLOVER}/classes`, { name: "9'a", grade_level_id: 1 }, SECRETARY);
  const added = await row("9'a");
  assert.deepEqual([ids(added.class), ids(added.homeroom)], [[A, B], [A]]);
  await call('PUT', `${ROLLOVER}/classes/${added.class_id}`, { name: '9Z' }, SECRETARY);
  assert.deepEqual(ids((await row('9Z')).class), []);
  await call('PUT', `${ROLLOVER}/classes/${added.class_id}`, { name: '9A' }, SECRETARY);
  assert.deepEqual(ids((await row('9A')).class), [A, B]);
});

test('the draft can be changed, by permitted users and with available teachers only', async () => {
  assert.equal((await set('9A', B, 'homeroom', true, A)).status, 403);
  assert.equal((await set('9A', SUSPENDED, 'class', true)).status, 404);
  assert.equal((await set('9A', SECRETARY, 'class', true)).status, 404);
  assert.equal((await set('9A', B, 'other', true)).status, 422);
  assert.equal((await call('PUT', `${ROLLOVER}/classes/9999/teachers/${B}`, { kind: 'class', assigned: true })).status, 404);

  await set('9A', A, 'homeroom', false);
  await set('9A', B, 'homeroom', true);
  await set('10A', A, 'class', true);
  await set('9A', A, 'class', false);
  await set('9A', A, 'class', true); // back to the proposal
  const ninth = await row('9A');
  assert.deepEqual([ids(ninth.class), ids(ninth.homeroom)], [[A, B], [B]]);
  assert.deepEqual(ids((await row('10A')).class), [A, TOP, DELETED]);
  assert.equal((await query('SELECT 1 FROM rollover_plan_assignments')).length, 3);
});

test('merged classes share their teachers, and a removal covers both', async () => {
  const second = await row('10B');
  await set('10B', B, 'class', true);
  await call('PUT', `${ROLLOVER}/classes/${second.class_id}`, { name: '10A' }, SECRETARY);
  assert.deepEqual(ids((await row('10A')).class), [A, B, TOP, DELETED]);
  await set('10A', B, 'class', false);
  assert.deepEqual(ids((await row('10A')).class), [A, TOP, DELETED]);
  await call('PUT', `${ROLLOVER}/classes/${second.class_id}`, { name: '10B' }, SECRETARY);
  assert.deepEqual(ids((await row('10B')).class), []);
});

test('a code that could not be sent is reported, and the earlier code still works', async () => {
  assert.equal((await call('POST', `${ROLLOVER}/code`)).status, 200);
  mailFails = true;
  const { status, message } = await call('POST', `${ROLLOVER}/code`);
  assert.equal(status, 503);
  assert.match(message, /שליחת הקוד לאימייל נכשלה/);
  mailFails = false;
  assert.equal((await query('SELECT 1 FROM admin_otps WHERE used = FALSE')).length, 1);
});

const execute = (fingerprint) => call('POST', `${ROLLOVER}/execute`, { password: PASSWORD, otp: sentCode, fingerprint });
let original;

test('a teacher who was suspended or deleted after the plan was viewed is not assigned', async () => {
  const viewed = (await plan()).fingerprint;
  assert.equal((await call('DELETE', `/users/${DELETED}`)).status, 200);
  await conn.query('UPDATE users SET is_suspended = TRUE WHERE id = ?', [TOP]);
  assert.equal((await execute(viewed)).status, 409);
  original = await state();

  assert.equal((await execute((await plan()).fingerprint)).status, 200);
  const assigned = await query(`SELECT c.name, a.kind, a.teacher_id FROM classes c JOIN (
      SELECT 'class' AS kind, teacher_id, class_id FROM teacher_classes
      UNION ALL SELECT 'homeroom', teacher_id, class_id FROM teacher_homeroom_classes) a ON a.class_id = c.id
    WHERE c.is_active = TRUE`);
  assert.deepEqual(assigned.map((a) => `${a.name} ${a.kind} ${a.teacher_id}`).sort(),
    ['10A class 3', '9A class 3', '9A class 4', '9A homeroom 4']);
  const now = await roles();
  assert.deepEqual([now[A], now[B], now[TOP], now[SUSPENDED]], ['teacher', 'Educator', 'Educator', 'Educator']);
});

test('undo brings back the assignments and roles, even after changes in the new year', async () => {
  const [{ id }] = await query("SELECT id FROM classes WHERE is_active = TRUE AND name = '10A'");
  assert.equal((await call('POST', `/users/${A}/assign-homeroom-classes`, { classIds: [id] })).status, 200);
  await call('POST', `${ROLLOVER}/code`);
  assert.equal((await call('POST', `${ROLLOVER}/undo`, { password: PASSWORD, otp: sentCode })).status, 200);
  assert.equal(await state(), original);
  assert.deepEqual(ids((await row('9A')).homeroom), [B]); // the draft keeps its changes
  assert.equal((await execute((await plan()).fingerprint)).status, 403); // the code was used
});
