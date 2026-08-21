const { pool } = require('../config/db');
const { buildUpdateClause } = require('../utils/buildUpdateClause');

async function findAll() {
  const [rows] = await pool.query(
    `SELECT c.*, gl.code AS grade_level_code, gl.label AS grade_level
     FROM classes c
     JOIN grade_levels gl ON gl.id = c.grade_level_id
     WHERE c.is_active = TRUE ORDER BY c.name ASC`
  );
  return rows;
}

async function findById(id) {
  const [rows] = await pool.query(
    `SELECT c.*, gl.code AS grade_level_code, gl.label AS grade_level
     FROM classes c
     JOIN grade_levels gl ON gl.id = c.grade_level_id
     WHERE c.id = ? LIMIT 1`,
    [id]
  );
  return rows[0] || null;
}

async function findByIds(ids) {
  if (!ids.length) return [];
  const [rows] = await pool.query(
    'SELECT id, name, student_count FROM classes WHERE id IN (?)',
    [ids]
  );
  return rows;
}

async function create({ name, student_count, grade_level_id, academic_year }) {
  const [result] = await pool.query(
    'INSERT INTO classes (name, student_count, grade_level_id, academic_year) VALUES (?, ?, ?, ?)',
    [name, student_count, grade_level_id, academic_year]
  );
  return result.insertId;
}

async function update(id, fields) {
  const { clause, values, hasFields } = buildUpdateClause(
    fields, ['name', 'student_count', 'grade_level_id', 'academic_year', 'is_active']
  );
  if (!hasFields) return false;
  await pool.query(`UPDATE classes SET ${clause} WHERE id = ?`, [...values, id]);
  return true;
}

async function getStudentsByClass(classId) {
  const [rows] = await pool.query(
    `SELECT id, name, id_number, student_number, phone_father, phone_mother, phone_home,
            parent_email, date_of_birth
     FROM students WHERE class_id = ? AND is_active = TRUE ORDER BY name ASC`,
    [classId]
  );
  return rows;
}

async function getAllStudents() {
  const [rows] = await pool.query(
    `SELECT s.id, s.name, s.id_number, s.student_number, s.class_id, s.date_of_birth,
            s.phone_father, s.phone_mother, s.phone_home, s.parent_email,
            c.name AS class_name
     FROM students s
     JOIN classes c ON c.id = s.class_id
     WHERE s.is_active = TRUE ORDER BY c.name ASC, s.name ASC`
  );
  return rows;
}

async function findStudentById(id) {
  const [rows] = await pool.query(
    `SELECT s.id, s.name, s.id_number, s.student_number, s.class_id, s.date_of_birth,
            s.phone_father, s.phone_mother, s.phone_home, s.parent_email,
            c.name AS class_name
     FROM students s
     JOIN classes c ON c.id = s.class_id
     WHERE s.id = ? LIMIT 1`,
    [id]
  );
  return rows[0] || null;
}

async function getNextStudentNumber() {
  const [rows] = await pool.query(
    "SELECT MAX(CAST(student_number AS UNSIGNED)) AS max_num FROM students WHERE student_number REGEXP '^[0-9]+$'"
  );
  return String((rows[0].max_num || 0) + 1);
}

async function createStudent({ name, id_number, class_id, date_of_birth, parent_email, phone_father, phone_mother, phone_home }) {
  const student_number = await getNextStudentNumber();
  const [result] = await pool.query(
    `INSERT INTO students (name, id_number, class_id, student_number, date_of_birth, parent_email, phone_father, phone_mother, phone_home)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [name, id_number || null, class_id, student_number, date_of_birth || null, parent_email || null,
      phone_father || null, phone_mother || null, phone_home || null]
  );
  await pool.query('UPDATE classes SET student_count = student_count + 1 WHERE id = ?', [class_id]);
  return result.insertId;
}

async function updateStudent(id, fields) {
  const allowed = ['name', 'id_number', 'class_id', 'date_of_birth',
    'parent_email', 'phone_father', 'phone_mother', 'phone_home'];
  const keys = Object.keys(fields).filter((k) => allowed.includes(k));
  if (!keys.length) return false;

  if (fields.class_id !== undefined) {
    const [[existing]] = await pool.query('SELECT class_id FROM students WHERE id = ?', [id]);
    const oldClassId = existing?.class_id;
    const newClassId = Number(fields.class_id);
    if (oldClassId && oldClassId !== newClassId) {
      await Promise.all([
        pool.query('UPDATE classes SET student_count = GREATEST(student_count - 1, 0) WHERE id = ?', [oldClassId]),
        pool.query('UPDATE classes SET student_count = student_count + 1 WHERE id = ?', [newClassId]),
      ]);
    }
  }

  const clause = keys.map((k) => `${k} = ?`).join(', ');
  const values = keys.map((k) => (fields[k] === '' ? null : fields[k]));
  await pool.query(`UPDATE students SET ${clause} WHERE id = ?`, [...values, id]);
  return true;
}

async function deleteStudent(id) {
  const [[row]] = await pool.query('SELECT class_id FROM students WHERE id = ?', [id]);
  await pool.query('DELETE FROM students WHERE id = ?', [id]);
  if (row?.class_id) {
    await pool.query('UPDATE classes SET student_count = GREATEST(student_count - 1, 0) WHERE id = ?', [row.class_id]);
  }
  return true;
}

async function archiveGrades(academicYear, conn) {
  const c = conn || pool;
  await c.query(
    `INSERT INTO grade_archives
       (student_id, student_name, subject_id, subject_name, teacher_name, exam_type, grade, max_grade, date, notes, academic_year)
     SELECT g.student_id, s.name, g.subject_id, sub.name,
            u.name, et.label, g.grade, g.max_grade, g.date, g.notes, ?
     FROM grades g
     JOIN students s   ON s.id = g.student_id
     JOIN subjects sub ON sub.id = g.subject_id
     JOIN exam_types et ON et.id = g.exam_type_id
     LEFT JOIN users u ON u.id = g.teacher_id`,
    [academicYear]
  );
}

async function createNewYearClasses(gradeLevelId, count, academicYear, conn) {
  const c = conn || pool;
  const [[level]] = await c.query('SELECT code FROM grade_levels WHERE id = ?', [gradeLevelId]);
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  for (let i = 0; i < count; i++) {
    const name = `${level.code}${letters[i]}`;
    await c.query(
      'INSERT IGNORE INTO classes (name, student_count, grade_level_id, academic_year) VALUES (?, 0, ?, ?)',
      [name, gradeLevelId, academicYear]
    );
  }
}

async function clearTeacherAssignments(conn) {
  const c = conn || pool;
  await c.query('DELETE FROM teacher_classes');
  await c.query('DELETE FROM teacher_subjects');
}

async function getArchivedGrades(studentId) {
  const [rows] = await pool.query(
    `SELECT id, student_id, student_name, subject_id, subject_name,
            teacher_name, exam_type, grade, max_grade, date, notes, academic_year
     FROM grade_archives WHERE student_id = ? ORDER BY academic_year DESC, date DESC`,
    [studentId]
  );
  return rows;
}


async function getGraduates() {
  const [rows] = await pool.query(
    `SELECT s.id, s.name, s.id_number, s.student_number, s.graduation_year,
            s.date_of_birth, s.phone_father, s.phone_mother, s.phone_home, s.parent_email,
            gl.label AS class_name
     FROM students s
     JOIN classes c  ON c.id  = s.class_id
     JOIN grade_levels gl ON gl.id = c.grade_level_id
     WHERE s.is_active = FALSE AND s.graduation_year IS NOT NULL
     ORDER BY s.graduation_year DESC, s.name ASC`
  );
  return rows;
}

async function getGradeLevelsOrdered() {
  const [rows] = await pool.query('SELECT * FROM grade_levels ORDER BY id ASC');
  return rows;
}

async function graduateTopYear(gradeLevelId, graduationYear, conn) {
  await (conn || pool).query(
    `UPDATE students s
     JOIN classes c ON c.id = s.class_id
     SET s.is_active = FALSE, s.graduation_year = ?
     WHERE c.grade_level_id = ? AND s.is_active = TRUE`,
    [graduationYear, gradeLevelId]
  );
}

async function promoteClasses(fromGradeLevelId, toGradeLevelId, newAcademicYear, conn) {
  const c = conn || pool;
  const [[fromLevel]] = await c.query('SELECT code FROM grade_levels WHERE id = ?', [fromGradeLevelId]);
  const [[toLevel]]   = await c.query('SELECT code FROM grade_levels WHERE id = ?', [toGradeLevelId]);
  // Replace leading grade code in name using SUBSTRING (MySQL 5.7+ compatible)
  // e.g. '9A' with fromCode='9', toCode='10' => CONCAT('10', SUBSTRING('9A', 2)) = '10A'
  const fromLen = fromLevel.code.length;
  await c.query(
    `UPDATE classes
     SET name = CONCAT('__tmp__', ?, SUBSTRING(name, ? + 1)), grade_level_id = ?, academic_year = ?
     WHERE grade_level_id = ? AND is_active = TRUE AND LEFT(name, ?) = ?`,
    [toLevel.code, fromLen, toGradeLevelId, newAcademicYear, fromGradeLevelId, fromLen, fromLevel.code]
  );
  await c.query(
    `UPDATE classes SET name = SUBSTRING(name, 8)
     WHERE name LIKE '__tmp__%' AND grade_level_id = ? AND is_active = TRUE`,
    [toGradeLevelId]
  );
}

async function deactivateTopLevelClasses(gradeLevelId, conn) {
  // Rename before deactivating to free up the UNIQUE name constraint
  await (conn || pool).query(
    `UPDATE classes SET name = CONCAT('__graduated__', id), is_active = FALSE
     WHERE grade_level_id = ?`,
    [gradeLevelId]
  );
}

async function updateClassesAcademicYear(gradeLevelId, newAcademicYear) {
  await pool.query(
    'UPDATE classes SET academic_year = ? WHERE grade_level_id = ? AND is_active = TRUE',
    [newAcademicYear, gradeLevelId]
  );
}

async function clearYearData(conn) {
  const c = conn || pool;
  await c.query('DELETE FROM print_request_classes');
  await c.query('DELETE FROM print_files');
  await c.query('DELETE FROM print_requests');
  await c.query('DELETE FROM teacher_homeroom_classes');
  await c.query('DELETE FROM notification_reads');
  await c.query('DELETE FROM notifications');
  await c.query('DELETE FROM message_reads');
  await c.query('DELETE FROM message_deletes');
  await c.query('DELETE FROM messages');
  await c.query('DELETE FROM grades');
}

async function getRolloverPreview() {
  const [levels] = await pool.query('SELECT * FROM grade_levels ORDER BY id ASC');
  const topLevel = levels[levels.length - 1];
  const [[{ graduating }]] = await pool.query(
    `SELECT COUNT(*) AS graduating FROM students s
     JOIN classes c ON c.id = s.class_id
     WHERE c.grade_level_id = ? AND s.is_active = TRUE`,
    [topLevel.id]
  );
  const [[{ promoting }]] = await pool.query(
    `SELECT COUNT(*) AS promoting FROM students s
     JOIN classes c ON c.id = s.class_id
     WHERE c.grade_level_id != ? AND s.is_active = TRUE`,
    [topLevel.id]
  );
  return { graduating: Number(graduating), promoting: Number(promoting), topLevel };
}

async function createOtp(userId, otpHash, expiresAt) {
  await pool.query('DELETE FROM admin_otps WHERE user_id = ?', [userId]);
  await pool.query(
    'INSERT INTO admin_otps (user_id, otp_hash, expires_at, used) VALUES (?, ?, ?, FALSE)',
    [userId, otpHash, expiresAt]
  );
}

async function validateAndConsumeOtp(userId, otpHash) {
  const [[row]] = await pool.query(
    'SELECT * FROM admin_otps WHERE user_id = ? AND otp_hash = ? AND used = FALSE AND expires_at > NOW()',
    [userId, otpHash]
  );
  if (!row) return false;
  await pool.query('UPDATE admin_otps SET used = TRUE WHERE id = ?', [row.id]);
  return true;
}

module.exports = {
  findAll, findById, findByIds, create, update,
  getStudentsByClass, getAllStudents, findStudentById,
  createStudent, updateStudent, deleteStudent,
  getGradeLevelsOrdered, graduateTopYear, promoteClasses, deactivateTopLevelClasses,
  clearYearData, getRolloverPreview,
  createOtp, validateAndConsumeOtp,
  archiveGrades, createNewYearClasses, clearTeacherAssignments, getArchivedGrades,
  getGraduates,
};
