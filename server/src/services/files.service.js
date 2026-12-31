const path = require('path');
const filesDAL = require('../dal/files.dal');
const { UPLOAD_DIR } = require('../config/multer');
const AppError = require('../utils/AppError');
const t = require('../locales/he');

const TEACHER_ROLES = ['teacher', 'Educator'];
const PRINT_STAFF_ROLES = ['secretary', 'admin'];

function isAddressedTo(message, { id, role }) {
  if (message.sender_id === id || message.recipient_id === id) return true;
  const target = message.recipient_role;
  return target === 'all'
    || target === role
    || (target === 'all_teachers' && TEACHER_ROLES.includes(role))
    || (target === 'all_secretaries' && role === 'secretary');
}

async function canAccess(storedName, user) {
  if (await filesDAL.isAvatar(storedName)) return true;

  const teacherFilter = PRINT_STAFF_ROLES.includes(user.role) ? null : user.id;
  if (await filesDAL.isPrintFile(storedName, teacherFilter)) return true;
  if (await filesDAL.isLibraryFileOf(storedName, user.id)) return true;

  const messages = await filesDAL.findMessagesByAttachment(storedName);
  return messages.some((message) => isAddressedTo(message, user));
}

// Unknown and forbidden files give the same answer, so names cannot be probed.
async function getFilePath(storedName, user) {
  const isPlainName = path.basename(storedName) === storedName;
  if (!isPlainName || !(await canAccess(storedName, user))) throw new AppError(t.errors.fileNotFound, 404);
  return path.join(UPLOAD_DIR, storedName);
}

module.exports = { getFilePath };
