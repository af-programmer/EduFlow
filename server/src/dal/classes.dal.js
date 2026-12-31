const { pool } = require('../config/db');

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
    'SELECT id, name, student_count FROM classes WHERE id IN (?) AND is_active = TRUE',
    [ids]
  );
  return rows;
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

// Grades of closed years, plus those archived before school years were kept.
async function getArchivedGrades(studentId) {
  const [rows] = await pool.query(
    `SELECT CONCAT('a', id) AS id, subject_name, teacher_name, exam_type, grade, max_grade, date, notes,
            CAST(LEFT(academic_year, 4) AS UNSIGNED) AS start_year, NULL AS class_name
     FROM grade_archives WHERE student_id = ?
     UNION ALL
     SELECT CONCAT('g', g.id), sub.name, u.name, et.label, g.grade, g.max_grade, g.date, g.notes, y.start_year, c.name
     FROM grades g
     JOIN school_years y ON y.id = g.school_year_id AND y.status = 'closed'
     JOIN subjects sub   ON sub.id = g.subject_id
     JOIN exam_types et  ON et.id = g.exam_type_id
     LEFT JOIN users u   ON u.id = g.teacher_id
     LEFT JOIN student_enrollments e ON e.student_id = g.student_id AND e.school_year_id = g.school_year_id
     LEFT JOIN classes c ON c.id = e.class_id
     WHERE g.student_id = ?
     ORDER BY start_year DESC, date DESC`,
    [studentId, studentId]
  );
  return rows;
}

// Everyone who is no longer studying here: graduates, and students who left before graduating.
async function getFormerStudents() {
  const [rows] = await pool.query(
    `SELECT s.id, s.name, s.id_number, s.student_number, s.graduation_year, h.name AS cohort_name,
            IF(c.name LIKE '\\_\\_graduated%', gl.label, c.name) AS class_name,
            y.start_year AS left_start_year, e.note
     FROM students s
     JOIN classes c       ON c.id = s.class_id
     JOIN grade_levels gl ON gl.id = c.grade_level_id
     LEFT JOIN cohorts h  ON h.graduation_year = s.graduation_year
     LEFT JOIN student_enrollments e ON e.student_id = s.id AND e.outcome = 'left'
     LEFT JOIN school_years y ON y.id = e.school_year_id
     WHERE s.is_active = FALSE AND (s.graduation_year IS NOT NULL OR e.student_id IS NOT NULL)
     ORDER BY s.name ASC`
  );
  return rows;
}

module.exports = {
  findAll, findById, findByIds,
  getStudentsByClass, getAllStudents, findStudentById,
  createStudent, updateStudent, deleteStudent,
  getArchivedGrades, getFormerStudents,
};
