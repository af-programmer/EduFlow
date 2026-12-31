const { pool } = require('../config/db');

const ACTIVE_YEAR_ID = "(SELECT id FROM school_years WHERE status = 'active')";

async function findActive(conn = pool, { lock = false } = {}) {
  const [rows] = await conn.query(`SELECT * FROM school_years WHERE status = 'active'${lock ? ' FOR UPDATE' : ''}`);
  return rows[0];
}

async function close(id, conn) {
  await conn.query("UPDATE school_years SET status = 'closed' WHERE id = ?", [id]);
}

async function open(startYear, conn) {
  const [result] = await conn.query("INSERT INTO school_years (start_year, status) VALUES (?, 'active')", [startYear]);
  return result.insertId;
}

async function reopen(startYear, conn) {
  await conn.query("UPDATE school_years SET status = 'active' WHERE start_year = ?", [startYear]);
}

async function remove(id, conn) {
  await conn.query('DELETE FROM school_years WHERE id = ?', [id]);
}

async function saveCohort(graduationYear, name, conn = pool) {
  await conn.query(
    'INSERT INTO cohorts (graduation_year, name) VALUES (?, ?) ON DUPLICATE KEY UPDATE name = VALUES(name)',
    [graduationYear, name]
  );
}

async function findCohortByName(name, conn = pool) {
  const [rows] = await conn.query('SELECT * FROM cohorts WHERE name = ?', [name]);
  return rows[0] || null;
}

async function removeUnusedCohort(graduationYear, conn) {
  await conn.query(
    `DELETE FROM cohorts WHERE graduation_year = ?
     AND NOT EXISTS (SELECT 1 FROM students WHERE students.graduation_year = cohorts.graduation_year)`,
    [graduationYear]
  );
}

async function hasGraduates(graduationYear) {
  const [rows] = await pool.query('SELECT 1 FROM students WHERE graduation_year = ? LIMIT 1', [graduationYear]);
  return rows.length > 0;
}

module.exports = {
  ACTIVE_YEAR_ID, findActive, close, open, reopen, remove,
  saveCohort, findCohortByName, removeUnusedCohort, hasGraduates,
};
