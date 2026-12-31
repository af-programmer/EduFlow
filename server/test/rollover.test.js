const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('crypto');
const http = require('http');
const bcrypt = require('bcryptjs');
const { createTestDatabase, dropTestDatabase, seed, runMigrations } = require('./helpers');
const { nextClassName } = require('../src/utils/nextClassName');
const { schoolYearLabel } = require('../src/utils/hebrewYear');
const app = require('../src/app');
const { pool } = require('../src/config/db');
const { signToken } = require('../src/config/jwt');

const ADMIN = 1, SECRETARY = 2, TEACHER_A = 3;
const CODE = '123456', PASSWORD = 'secret-pass';
let conn, server, baseUrl;

before(async () => {
  conn = await createTestDatabase();
  await runMigrations(conn);
  await seed(conn); // 9A: student 1 (with a grade), 9B: student 2
  await conn.query("UPDATE school_years SET start_year = 2026");
  await conn.query(`INSERT INTO classes (id, name, grade_level_id, school_year_id, student_count)
    SELECT 3,'10A',2,id,2 FROM school_years UNION SELECT 4,'חכמה',1,id,7 FROM school_years`);
  await conn.query(`INSERT INTO students (id, name, class_id, phone_home) VALUES
    (3,'Graduate',3,'1'),(4,'Repeats',3,'1'),(5,'Leaves',1,'1'),(6,'Switches',1,'1')`);
  await conn.query('UPDATE classes SET student_count = 3 WHERE id = 1');
  await conn.query('UPDATE classes SET student_count = 1 WHERE id = 2');
  await conn.query('INSERT INTO user_credentials (user_id, password_hash) VALUES (1, ?)', [bcrypt.hashSync(PASSWORD, 4)]);
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  baseUrl = `http://localhost:${server.address().port}/api`;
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
const giveCode = () => conn.query(
  `REPLACE INTO admin_otps (user_id, otp_hash, expires_at) VALUES (1, ?, NOW() + INTERVAL 1 HOUR)`,
  [crypto.createHash('sha256').update(CODE).digest('hex')]
);
const plan = async () => (await call('GET', '/school-years/rollover')).data.plan;
const TABLES = ['classes', 'students', 'grades', 'teacher_classes', 'school_years', 'print_requests', 'messages', 'cohorts', 'student_enrollments'];
const snapshot = async () => Object.fromEntries(await Promise.all(TABLES.map(async (name) =>
  [name, (await query(`SELECT * FROM ${name}`)).map(({ updated_at, ...row }) => JSON.stringify(row)).sort()])));

test('class names move up in numbers and in Hebrew letters', () => {
  assert.equal(nextClassName('9A', '9', '10'), '10A');
  assert.equal(nextClassName('ט1', '9', '10'), 'י1');
  assert.equal(nextClassName("ט'2", '9', '10'), 'י2');
  assert.equal(nextClassName('י"א 2', '11', '12'), 'יב 2');
  assert.equal(nextClassName('יא 2', '10', '11'), null);
  assert.equal(nextClassName('חכמה', '9', '10'), null);
  assert.equal(schoolYearLabel(2026), 'תשפ"ז (2026-2027)');
});

test('teachers have no access, and a secretary cannot approve', async () => {
  assert.equal((await call('GET', '/school-years/rollover', undefined, TEACHER_A)).status, 403);
  assert.equal((await call('POST', '/school-years/rollover', undefined, SECRETARY)).status, 200);
  assert.equal((await call('POST', '/school-years/rollover', undefined, SECRETARY)).status, 409);
  for (const action of ['execute', 'undo', 'code']) {
    assert.equal((await call('POST', `/school-years/rollover/${action}`, {}, SECRETARY)).status, 403);
  }
});

test('nothing is skipped silently: missing names and a missing cohort block the plan', async () => {
  const { problems, classes } = await plan();
  assert.equal(problems.length, 2);
  assert.match(problems[0], /חכמה/);
  assert.equal((await call('POST', '/school-years/rollover/submit', undefined, SECRETARY)).status, 400);
  const unnamed = classes.find((c) => c.source_name === 'חכמה');
  await call('PUT', `/school-years/rollover/classes/${unnamed.id}`, { name: '10C' }, SECRETARY);
  await call('PUT', '/school-years/rollover/settings', { to_start_year: 2027, cohort_name: 'נ"ה' }, SECRETARY);
  assert.deepEqual((await plan()).problems, []);
});

test('exceptions are planned, and an edit after submitting needs a new submission', async () => {
  const id = async (name) => (await plan()).classes.find((c) => c.name === name).id;
  await call('PUT', '/school-years/rollover/students/5', { action: 'left', note: 'עברה דירה' }, SECRETARY);
  await call('PUT', '/school-years/rollover/students/6', { action: 'place', target_class_id: await id('10B') }, SECRETARY);
  assert.equal((await call('POST', '/school-years/rollover/submit', undefined, SECRETARY)).data.plan.status, 'pending');

  await call('POST', '/school-years/rollover/classes', { name: '10D', grade_level_id: 2 }, SECRETARY);
  await call('PUT', '/school-years/rollover/students/4', { action: 'place', target_class_id: await id('10D') }, SECRETARY);
  const current = await plan();
  assert.equal(current.status, 'draft');
  assert.deepEqual(current.summary, { promoted: 3, stayed: 1, moved: 0, left: 1, graduated: 1 });
  assert.equal((await call('DELETE', `/school-years/rollover/classes/${await id('10D')}`)).status, 409);
});

let original;
test('execution needs the password, the code and the version that was viewed', async () => {
  original = await snapshot();
  await giveCode();
  const { fingerprint } = await plan();
  const execute = (body) => call('POST', '/school-years/rollover/execute', { password: PASSWORD, otp: CODE, fingerprint, ...body });
  assert.equal((await execute({ fingerprint: 'old' })).status, 409);
  assert.equal((await execute({ otp: '000000' })).status, 403);
  assert.equal((await execute({ password: 'wrong' })).status, 403);
  assert.deepEqual(await snapshot(), original);
  assert.equal((await execute()).status, 200); // the wrong password did not use up the code
});

test('after execution everyone is in the right place and the old year is intact', async () => {
  const students = await query(`SELECT s.id, c.name, s.is_active, s.graduation_year FROM students s JOIN classes c ON c.id = s.class_id ORDER BY s.id`);
  assert.deepEqual(students.map((s) => [s.name, s.is_active, s.graduation_year]), [
    ['10A', 1, null], ['10B', 1, null], ['10A', 0, 2027], ['10D', 1, null], ['9A', 0, null], ['10B', 1, null],
  ]);
  const current = (await call('GET', '/classes')).data;
  assert.deepEqual(current.map((c) => [c.name, c.student_count]), [['10A', 1], ['10B', 2], ['10C', 7], ['10D', 1]]);

  assert.deepEqual((await call('GET', '/grades/student/1')).data, []);
  const past = (await call('GET', '/classes/students/1/grade-archives')).data;
  assert.deepEqual([past.length, past[0].academic_year, past[0].class_name, Number(past[0].grade)], [1, 'תשפ"ז', '9A', 90]);
  const after = await snapshot();
  for (const table of ['grades', 'teacher_classes', 'print_requests', 'messages']) assert.deepEqual(after[table], original[table]);

  const former = (await call('GET', '/classes/graduates')).data;
  assert.deepEqual(former.map((s) => [s.name, s.cohort_name, s.class_name, s.left_in, s.note]), [
    ['Graduate', 'נ"ה', '10A', null, null], ['Leaves', null, '9A', 'תשפ"ז (2026-2027)', 'עברה דירה'],
  ]);
});

test('a grade of a closed year cannot be changed, and a student cannot be put in a closed class', async () => {
  const [{ id }] = await query('SELECT id FROM grades');
  assert.equal((await call('PUT', `/grades/${id}`, { grade: 100 }, TEACHER_A)).status, 403);
  assert.equal((await call('POST', '/classes/students', { name: 'x', class_id: 1, phone_home: '1' })).status, 400);
});

test('undo is refused once grades were entered, and otherwise restores everything', async () => {
  const undo = () => call('POST', '/school-years/rollover/undo', { password: PASSWORD, otp: CODE });
  await giveCode();
  await conn.query(`INSERT INTO grades (student_id, subject_id, exam_type_id, grade, date, school_year_id)
    SELECT 1,1,1,50,'2027-10-01',id FROM school_years WHERE status = 'active'`);
  assert.equal((await undo()).status, 409);
  await conn.query('DELETE FROM grades WHERE grade = 50');

  const { status, data } = await undo();
  assert.equal(status, 200);
  assert.deepEqual(await snapshot(), original);
  assert.equal(data.plan.status, 'draft');
  assert.equal(data.plan.exceptions.length, 3);
});

test('a cohort name belongs to one year', async () => {
  await conn.query('UPDATE students SET is_active = FALSE, graduation_year = 2020 WHERE id = 3');
  assert.equal((await call('PUT', '/school-years/cohorts/2020', { name: 'נ"ה' })).status, 200);
  assert.equal((await call('PUT', '/school-years/cohorts/1999', { name: 'א' })).status, 404);
  assert.equal((await call('PUT', '/school-years/cohorts/2020', { name: 'מ"ח' }, SECRETARY)).status, 403);
  assert.match((await plan()).problems.join(), /נ"ה/);
});
