// A sensitive action needs the admin's password and a one-time code sent to their email.
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const adminOtpsDAL = require('../dal/adminOtps.dal');
const usersDAL = require('../dal/users.dal');
const { sendOtpEmail } = require('../config/mailer');
const logger = require('../config/logger');
const AppError = require('../utils/AppError');
const t = require('../locales/he');

const CODE_TTL_MS = 5 * 60 * 1000;

const hashCode = (code) => crypto.createHash('sha256').update(String(code)).digest('hex');

async function sendCode(userId) {
  const user = await usersDAL.findById(userId);
  if (!user) throw new AppError(t.errors.userNotFound, 404);
  const code = String(crypto.randomInt(100000, 1000000));
  // Saved only once it was sent, so a failure does not cancel a code that already arrived.
  try {
    await sendOtpEmail(user.email, user.name, code);
  } catch (err) {
    logger.error('Sending the approval code failed', { code: err.code, message: err.message });
    throw new AppError(t.errors.otpSendFailed, 503);
  }
  await adminOtpsDAL.save(userId, hashCode(code), new Date(Date.now() + CODE_TTL_MS));
}

// The password is checked first, so a typing mistake does not use up the code.
async function verify(userId, { password, otp }) {
  const passwordHash = await usersDAL.findPasswordHash(userId);
  if (!passwordHash || !(await bcrypt.compare(password, passwordHash))) throw new AppError(t.errors.wrongPassword, 403);
  if (!(await adminOtpsDAL.consume(userId, hashCode(otp)))) throw new AppError(t.errors.otpInvalid, 403);
}

module.exports = { sendCode, verify };
