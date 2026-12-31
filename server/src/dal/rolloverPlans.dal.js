const { pool } = require('../config/db');

async function findOpen(conn = pool) {
  const [rows] = await conn.query("SELECT * FROM rollover_plans WHERE status IN ('draft','pending') ORDER BY id DESC LIMIT 1");
  return rows[0] || null;
}

async function findExecutedInto(startYear, conn = pool) {
  const [rows] = await conn.query(
    `SELECT p.*, u.name AS approved_by_name FROM rollover_plans p LEFT JOIN users u ON u.id = p.approved_by
     WHERE p.status = 'executed' AND p.to_start_year = ? ORDER BY p.id DESC LIMIT 1`,
    [startYear]
  );
  return rows[0] || null;
}

async function create({ fromStartYear, toStartYear, userId }, conn) {
  const [result] = await conn.query(
    'INSERT INTO rollover_plans (from_start_year, to_start_year, created_by) VALUES (?, ?, ?)',
    [fromStartYear, toStartYear, userId]
  );
  return result.insertId;
}

async function updateSettings(id, { cohort_name, to_start_year }) {
  await pool.query(
    'UPDATE rollover_plans SET cohort_name = ?, to_start_year = ? WHERE id = ?',
    [cohort_name || null, to_start_year, id]
  );
}

async function setStatus(id, status, conn = pool) {
  await conn.query('UPDATE rollover_plans SET status = ? WHERE id = ?', [status, id]);
}

async function markExecuted(id, userId, conn) {
  await conn.query("UPDATE rollover_plans SET status = 'executed', approved_by = ?, executed_at = NOW() WHERE id = ?", [userId, id]);
}

async function getClasses(planId, conn = pool) {
  const [rows] = await conn.query('SELECT * FROM rollover_plan_classes WHERE plan_id = ? ORDER BY grade_level_id, id', [planId]);
  return rows;
}

async function addClass(planId, { source_class_id = null, grade_level_id, name }, conn = pool) {
  await conn.query(
    'INSERT IGNORE INTO rollover_plan_classes (plan_id, source_class_id, grade_level_id, name) VALUES (?, ?, ?, ?)',
    [planId, source_class_id, grade_level_id, name]
  );
}

async function renameClass(planId, id, name) {
  await pool.query('UPDATE rollover_plan_classes SET name = ? WHERE id = ? AND plan_id = ?', [name, id, planId]);
}

async function removeAddedClass(planId, id) {
  const [result] = await pool.query(
    'DELETE FROM rollover_plan_classes WHERE id = ? AND plan_id = ? AND source_class_id IS NULL', [id, planId]
  );
  return result.affectedRows > 0;
}

async function getStudents(planId, conn = pool) {
  const [rows] = await conn.query('SELECT * FROM rollover_plan_students WHERE plan_id = ?', [planId]);
  return rows;
}

async function saveStudent(planId, studentId, { action, target_class_id, note }) {
  await pool.query(
    `INSERT INTO rollover_plan_students (plan_id, student_id, action, target_class_id, note) VALUES (?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE action = VALUES(action), target_class_id = VALUES(target_class_id), note = VALUES(note)`,
    [planId, studentId, action, action === 'place' ? target_class_id : null, note || null]
  );
}

async function removeStudent(planId, studentId) {
  await pool.query('DELETE FROM rollover_plan_students WHERE plan_id = ? AND student_id = ?', [planId, studentId]);
}

module.exports = {
  findOpen, findExecutedInto, create, updateSettings, setStatus, markExecuted,
  getClasses, addClass, renameClass, removeAddedClass, getStudents, saveStudent, removeStudent,
};
