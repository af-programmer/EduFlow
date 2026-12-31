const { pool } = require('../config/db');

async function isAvatar(storedName) {
  const [rows] = await pool.query('SELECT 1 FROM users WHERE avatar_url = ? LIMIT 1', [`/uploads/${storedName}`]);
  return rows.length > 0;
}

async function isPrintFile(storedName, teacherId = null) {
  const [rows] = await pool.query(
    `SELECT 1 FROM print_files pf
     JOIN print_requests pr ON pr.id = pf.print_request_id
     WHERE pf.stored_name = ? AND (? IS NULL OR pr.teacher_id = ?) LIMIT 1`,
    [storedName, teacherId, teacherId]
  );
  return rows.length > 0;
}

async function isLibraryFileOf(storedName, teacherId) {
  const [rows] = await pool.query(
    'SELECT 1 FROM teacher_library WHERE stored_name = ? AND teacher_id = ? LIMIT 1',
    [storedName, teacherId]
  );
  return rows.length > 0;
}

async function findMessagesByAttachment(storedName) {
  const [rows] = await pool.query(
    'SELECT sender_id, recipient_id, recipient_role FROM messages WHERE attachment_path = ?',
    [storedName]
  );
  return rows;
}

module.exports = { isAvatar, isPrintFile, isLibraryFileOf, findMessagesByAttachment };
