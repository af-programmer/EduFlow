// Teacher assignments during a rollover: this year's, the changes made in the draft, and next year's.
const { pool } = require('../config/db');

const TABLES = { class: 'teacher_classes', homeroom: 'teacher_homeroom_classes' };
const TEACHER_ROLES = "('teacher', 'Educator')";

// A suspended or inactive teacher is not assigned to the new year.
async function getAvailableTeachers(conn = pool, { lock = false } = {}) {
  const [rows] = await conn.query(
    `SELECT u.id, u.name, r.name AS role FROM users u JOIN roles r ON r.id = u.role_id
     WHERE r.name IN ${TEACHER_ROLES} AND u.is_active = TRUE AND u.is_suspended = FALSE
     ORDER BY u.name, u.id${lock ? ' FOR UPDATE OF u' : ''}`
  );
  return rows;
}

async function getCurrent(conn = pool) {
  const [rows] = await conn.query(
    Object.entries(TABLES).map(([kind, table]) =>
      `SELECT '${kind}' AS kind, a.teacher_id, a.class_id FROM ${table} a JOIN classes c ON c.id = a.class_id AND c.is_active = TRUE`
    ).join(' UNION ALL ')
  );
  return rows;
}

async function getChanges(planId, conn = pool) {
  const [rows] = await conn.query(
    `SELECT a.* FROM rollover_plan_assignments a JOIN rollover_plan_classes c ON c.id = a.plan_class_id WHERE c.plan_id = ?`,
    [planId]
  );
  return rows;
}

async function clearChange(planClassIds, teacherId, kind, conn) {
  await conn.query(
    'DELETE FROM rollover_plan_assignments WHERE plan_class_id IN (?) AND teacher_id = ? AND kind = ?', [planClassIds, teacherId, kind]
  );
}

async function saveChange({ planClassId, teacherId, kind, action }, conn) {
  await conn.query(
    'INSERT INTO rollover_plan_assignments (plan_class_id, teacher_id, kind, action) VALUES (?, ?, ?, ?)',
    [planClassId, teacherId, kind, action]
  );
}

async function assign(kind, classId, teacherIds, conn) {
  if (!teacherIds.length) return;
  await conn.query(`INSERT INTO ${TABLES[kind]} (teacher_id, class_id) VALUES ?`, [teacherIds.map((id) => [id, classId])]);
}

async function recordRoles(planId, conn) {
  await conn.query(
    `INSERT INTO rollover_plan_roles (plan_id, user_id, role_id)
     SELECT ?, u.id, u.role_id FROM users u JOIN roles r ON r.id = u.role_id WHERE r.name IN ${TEACHER_ROLES}`, [planId]
  );
}

async function setRole(teacherIds, roleName, conn) {
  if (!teacherIds.length) return;
  await conn.query('UPDATE users SET role_id = (SELECT id FROM roles WHERE name = ?) WHERE id IN (?)', [roleName, teacherIds]);
}

// Someone who has since become a secretary or an admin keeps the new role.
async function restoreRoles(planId, conn) {
  await conn.query(
    `UPDATE users u JOIN rollover_plan_roles p ON p.user_id = u.id AND p.plan_id = ?
     JOIN roles r ON r.id = u.role_id AND r.name IN ${TEACHER_ROLES}
     SET u.role_id = p.role_id`, [planId]
  );
  await conn.query('DELETE FROM rollover_plan_roles WHERE plan_id = ?', [planId]);
}

module.exports = {
  getAvailableTeachers, getCurrent, getChanges, clearChange, saveChange, assign, recordRoles, setRole, restoreRoles,
};
