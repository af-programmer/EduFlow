const { pool } = require('../config/db');

async function save(userId, otpHash, expiresAt) {
  await pool.query('DELETE FROM admin_otps WHERE user_id = ?', [userId]);
  await pool.query(
    'INSERT INTO admin_otps (user_id, otp_hash, expires_at, used) VALUES (?, ?, ?, FALSE)',
    [userId, otpHash, expiresAt]
  );
}

async function consume(userId, otpHash) {
  const [result] = await pool.query(
    'UPDATE admin_otps SET used = TRUE WHERE user_id = ? AND otp_hash = ? AND used = FALSE AND expires_at > NOW()',
    [userId, otpHash]
  );
  return result.affectedRows === 1;
}

module.exports = { save, consume };
