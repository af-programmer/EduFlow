const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const http = require('http');
const path = require('path');
const { createTestDatabase, dropTestDatabase, seed, runMigrations } = require('./helpers');
const { Server } = require('socket.io');
const { io: connect } = require('socket.io-client');
const app = require('../src/app');
const { pool } = require('../src/config/db');
const { signToken } = require('../src/config/jwt');
const { UPLOAD_DIR } = require('../src/config/multer');
const { setupNotificationsSocket } = require('../src/config/notificationsSocket');

const ADMIN = 1, SECRETARY = 2, TEACHER_A = 3, TEACHER_B = 4;
let conn, server, io, baseUrl;

before(async () => {
  conn = await createTestDatabase();
  await runMigrations(conn);
  await seed(conn);
  for (const name of ['avatar.png', 'exam.pdf', 'note.pdf', 'all.pdf', 'orphan.pdf']) {
    fs.writeFileSync(path.join(UPLOAD_DIR, name), 'data');
  }
  server = http.createServer(app);
  io = new Server(server);
  setupNotificationsSocket(io.of('/notifications'));
  await new Promise((resolve) => server.listen(0, resolve));
  baseUrl = `http://localhost:${server.address().port}`;
});

after(async () => {
  io.close();
  server.closeAllConnections();
  await pool.end();
  await dropTestDatabase(conn);
  fs.rmSync(UPLOAD_DIR, { recursive: true, force: true });
});

const get = (url, userId) =>
  fetch(baseUrl + url, { headers: userId ? { Authorization: `Bearer ${signToken({ id: userId })}` } : {} });
const status = async (url, userId) => (await get(url, userId)).status;

test('a teacher sees students only of their own classes', async () => {
  assert.equal(await status('/api/classes/1', TEACHER_A), 200);
  assert.equal(await status('/api/classes/2', TEACHER_A), 403);
  assert.equal(await status('/api/classes/2/students', TEACHER_A), 403);
  assert.equal(await status('/api/classes/2', SECRETARY), 200);
});

test('a teacher with no subjects sees no grades', async () => {
  const forA = await (await get('/api/grades/student/1', TEACHER_A)).json();
  const forB = await (await get('/api/grades/student/1', TEACHER_B)).json();
  assert.equal(forA.data.length, 1);
  assert.deepEqual(forB.data, []);
});

test('a teacher cannot read a print request of another teacher', async () => {
  assert.equal(await status('/api/print-requests/1', TEACHER_A), 200);
  assert.equal(await status('/api/print-requests/1', SECRETARY), 200);
  assert.equal(await status('/api/print-requests/1', TEACHER_B), 403);
});

test('files are served only to those allowed to see them', async () => {
  assert.equal(await status('/api/files/exam.pdf'), 401);
  assert.equal(await status('/api/files/exam.pdf', TEACHER_A), 200);
  assert.equal(await status('/api/files/exam.pdf', SECRETARY), 200);
  assert.equal(await status('/api/files/exam.pdf', TEACHER_B), 404);

  assert.equal(await status('/api/files/note.pdf', TEACHER_A), 200);
  assert.equal(await status('/api/files/note.pdf', TEACHER_B), 404);
  assert.equal(await status('/api/files/all.pdf', TEACHER_B), 200);
  assert.equal(await status('/api/files/all.pdf', SECRETARY), 404);

  assert.equal(await status('/api/files/avatar.png', TEACHER_B), 200);
  assert.equal(await status('/api/files/orphan.pdf', ADMIN), 404);
  assert.equal(await status('/api/files/..%2F..%2Fpackage.json', ADMIN), 404);
  assert.equal(await status('/uploads/exam.pdf', TEACHER_A), 404);
});

test('a suspended user loses access before the token expires', async () => {
  await conn.query('UPDATE users SET is_suspended = 1 WHERE id = ?', [TEACHER_B]);
  assert.equal(await status('/api/classes', TEACHER_B), 401);
  await conn.query('UPDATE users SET is_suspended = 0 WHERE id = ?', [TEACHER_B]);
  assert.equal(await status('/api/classes', TEACHER_B), 200);
});

function openSocket(auth) {
  const socket = connect(`${baseUrl}/notifications`, { auth, transports: ['websocket'], reconnection: false });
  return new Promise((resolve) => {
    socket.on('connect', () => resolve({ socket, connected: true }));
    socket.on('connect_error', () => resolve({ socket, connected: false }));
  });
}

test('the notifications socket rejects a claimed identity', async () => {
  const { socket, connected } = await openSocket({ userId: ADMIN, role: 'admin' });
  socket.close();
  assert.equal(connected, false);
});

test('the notifications socket joins rooms by token, not by claim', async () => {
  const { socket, connected } = await openSocket({ token: signToken({ id: TEACHER_A }), userId: ADMIN, role: 'admin' });
  assert.equal(connected, true);
  const [serverSocket] = await io.of('/notifications').fetchSockets();
  assert.ok(serverSocket.rooms.has('user:3'));
  assert.ok(!serverSocket.rooms.has('user:1') && !serverSocket.rooms.has('role:admin'));
  socket.close();
});

test('viewing students is written to the audit log, a refusal is not', async () => {
  await conn.query('DELETE FROM audit_logs');
  await get('/api/classes/2', TEACHER_A);
  await get('/api/classes/1', TEACHER_A);
  await new Promise((resolve) => setTimeout(resolve, 200));
  const [rows] = await conn.query('SELECT user_id, action, entity, entity_id FROM audit_logs');
  assert.deepEqual(rows, [{ user_id: TEACHER_A, action: 'view', entity: 'class_students', entity_id: '1' }]);
});
