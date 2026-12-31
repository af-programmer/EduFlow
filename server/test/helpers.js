// The tests rebuild their own database and never touch the one in .env.
require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const fs = require('fs');
const os = require('os');
const path = require('path');

const TEST_DB = `eduflow_test_${process.pid}`; // one per test file, so files can run in parallel
process.env.DB_NAME = TEST_DB;
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret';
process.env.UPLOAD_DIR = path.relative(
  path.join(__dirname, '..'),
  fs.mkdtempSync(path.join(os.tmpdir(), 'eduflow-uploads-'))
);

const mysql = require('mysql2/promise');
const { runMigrations } = require('../src/config/migrations');

const connectionOptions = {
  host: process.env.DB_HOST,
  port: parseInt(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
};

async function createTestDatabase() {
  const conn = await mysql.createConnection(connectionOptions);
  await conn.query(`DROP DATABASE IF EXISTS ${TEST_DB}`);
  await conn.query(`CREATE DATABASE ${TEST_DB} CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
  await conn.query(`USE ${TEST_DB}`);
  return conn;
}

async function dropTestDatabase(conn) {
  await conn.query(`DROP DATABASE IF EXISTS ${TEST_DB}`);
  await conn.end();
}

async function seed(conn) {
  await conn.query("INSERT INTO roles (id, name) VALUES (1,'admin'),(2,'secretary'),(3,'teacher'),(4,'Educator')");
  await conn.query(`INSERT INTO users (id, name, email, role_id, avatar_url) VALUES
    (1,'Admin','admin@test.local',1,NULL), (2,'Secretary','sec@test.local',2,NULL),
    (3,'Teacher A','a@test.local',3,'/uploads/avatar.png'), (4,'Teacher B','b@test.local',3,NULL)`);
  await conn.query("INSERT INTO grade_levels (id, code, label) VALUES (1,'9','9th'),(2,'10','10th')");
  await conn.query("INSERT INTO classes (id, name, grade_level_id, school_year_id) SELECT 1,'9A',1,id FROM school_years UNION SELECT 2,'9B',1,id FROM school_years");
  await conn.query("INSERT INTO students (id, name, class_id, id_number, phone_home) VALUES (1,'Student 1',1,'111','02'),(2,'Student 2',2,'222','03')");
  await conn.query("INSERT INTO subjects (id, name) VALUES (1,'Math'),(2,'History')");
  await conn.query('INSERT INTO teacher_classes (teacher_id, class_id) VALUES (3,1),(4,2),(4,1)');
  await conn.query('INSERT INTO teacher_subjects (teacher_id, subject_id) VALUES (3,1)');
  await conn.query("INSERT INTO exam_types (id, code, label) VALUES (1,'test','Test')");
  await conn.query("INSERT INTO grades (student_id, subject_id, teacher_id, exam_type_id, grade, date, school_year_id) SELECT 1,1,3,1,90,'2026-11-01',id FROM school_years");
  await conn.query("INSERT INTO print_priorities (id, code, label) VALUES (1,'normal','Normal')");
  await conn.query("INSERT INTO print_statuses (id, code, label) VALUES (1,'pending','Pending')");
  await conn.query("INSERT INTO print_requests (id, teacher_id, subject_id, priority_id, status_id, lesson_date) VALUES (1,3,1,1,1,'2026-11-02')");
  await conn.query("INSERT INTO print_files (print_request_id, original_name, stored_name, file_path, file_size, mime_type) VALUES (1,'exam.pdf','exam.pdf','exam.pdf',4,'application/pdf')");
  await conn.query("INSERT INTO messages (sender_id, recipient_id, body, attachment_path, attachment_name) VALUES (2,3,'hi','note.pdf','note.pdf')");
  await conn.query("INSERT INTO messages (sender_id, recipient_role, body, attachment_path, attachment_name) VALUES (1,'all_teachers','hi','all.pdf','all.pdf')");
}

module.exports = { createTestDatabase, dropTestDatabase, seed, runMigrations };
