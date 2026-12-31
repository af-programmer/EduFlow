// Reads and writes on the school's own records during a rollover. Every write runs in the caller's transaction.
const { pool } = require('../config/db');

async function getGradeLevels(conn = pool) {
  const [rows] = await conn.query('SELECT * FROM grade_levels ORDER BY id ASC');
  return rows;
}

async function getCurrentClasses(conn = pool) {
  const [rows] = await conn.query(
    'SELECT id, name, grade_level_id, student_count FROM classes WHERE is_active = TRUE ORDER BY grade_level_id, name'
  );
  return rows;
}

async function getCurrentStudents(conn = pool, { lock = false } = {}) {
  const [rows] = await conn.query(
    `SELECT s.id, s.name, s.student_number, s.class_id FROM students s
     JOIN classes c ON c.id = s.class_id AND c.is_active = TRUE
     WHERE s.is_active = TRUE ORDER BY s.name, s.id${lock ? ' FOR UPDATE' : ''}`
  );
  return rows;
}

async function createClass({ name, gradeLevelId, schoolYearId, studentCount }, conn) {
  const [result] = await conn.query(
    'INSERT INTO classes (name, grade_level_id, school_year_id, student_count) VALUES (?, ?, ?, ?)',
    [name, gradeLevelId, schoolYearId, studentCount]
  );
  return result.insertId;
}

async function closeClasses(planId, conn) {
  await conn.query('UPDATE classes SET is_active = FALSE, closed_by_plan_id = ? WHERE is_active = TRUE', [planId]);
}

async function recordEnrollments(rows, conn) {
  if (!rows.length) return;
  await conn.query(
    'INSERT INTO student_enrollments (student_id, school_year_id, class_id, outcome, note, plan_id) VALUES ?', [rows]
  );
}

async function moveStudents(studentIds, classId, conn) {
  if (studentIds.length) await conn.query('UPDATE students SET class_id = ? WHERE id IN (?)', [classId, studentIds]);
}

async function deactivateStudents(studentIds, graduationYear, conn) {
  if (!studentIds.length) return;
  await conn.query('UPDATE students SET is_active = FALSE, graduation_year = ? WHERE id IN (?)', [graduationYear, studentIds]);
}

// What was entered since the rollover. Anything here would be lost by undoing it, except assignments.
async function countNewData(schoolYearId, planId, conn = pool) {
  const [[counts]] = await conn.query(
    `SELECT
       (SELECT COUNT(*) FROM grades WHERE school_year_id = ?) AS grades,
       (SELECT COUNT(DISTINCT p.print_request_id) FROM print_request_classes p JOIN classes c ON c.id = p.class_id
         WHERE c.school_year_id = ?) AS printRequests,
       (SELECT COUNT(*) FROM students s JOIN classes c ON c.id = s.class_id
         WHERE c.school_year_id = ? AND NOT EXISTS
           (SELECT 1 FROM student_enrollments e WHERE e.student_id = s.id AND e.plan_id = ?)) AS students,
       (SELECT COUNT(*) FROM teacher_classes t JOIN classes c ON c.id = t.class_id WHERE c.school_year_id = ?)
       + (SELECT COUNT(*) FROM teacher_homeroom_classes t JOIN classes c ON c.id = t.class_id WHERE c.school_year_id = ?) AS assignments`,
    [schoolYearId, schoolYearId, schoolYearId, planId, schoolYearId, schoolYearId]
  );
  return counts;
}

async function restoreStudents(planId, conn) {
  await conn.query(
    `UPDATE students s JOIN student_enrollments e ON e.student_id = s.id AND e.plan_id = ?
     SET s.class_id = e.class_id, s.is_active = TRUE, s.graduation_year = NULL`,
    [planId]
  );
  await conn.query('DELETE FROM student_enrollments WHERE plan_id = ?', [planId]);
}

async function restoreClasses(planId, newYearId, conn) {
  await conn.query('DELETE FROM classes WHERE school_year_id = ?', [newYearId]);
  await conn.query('UPDATE classes SET is_active = TRUE, closed_by_plan_id = NULL WHERE closed_by_plan_id = ?', [planId]);
}

module.exports = {
  getGradeLevels, getCurrentClasses, getCurrentStudents, createClass, closeClasses, recordEnrollments,
  moveStudents, deactivateStudents, countNewData, restoreStudents, restoreClasses,
};
