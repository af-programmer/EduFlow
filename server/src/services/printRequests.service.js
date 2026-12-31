const path = require('path');
const printRequestsDAL = require('../dal/printRequests.dal');
const printRequestsQueryDAL = require('../dal/printRequestsQuery.dal');
const classesDAL = require('../dal/classes.dal');
const notificationsDAL = require('../dal/notifications.dal');
const libraryDAL = require('../dal/library.dal');
const { UPLOAD_DIR } = require('../config/multer');
const { calculateTotalCopies } = require('../utils/calculateCopies');
const { paginate, paginateResponse } = require('../utils/paginate');
const AppError = require('../utils/AppError');
const t = require('../locales/he');

const TEACHER_ROLES = ['teacher', 'Educator'];

function safeStoredName(storedName) {
  const resolved = path.resolve(UPLOAD_DIR, storedName);
  if (!resolved.startsWith(path.resolve(UPLOAD_DIR))) throw new AppError(t.errors.invalidFilePath, 400);
  return storedName;
}

async function createPrintRequest(teacherId, { subject_id, priority, lesson_date, lesson_time, class_ids, notes, library_file_id }, files) {
  if (!files?.length && !library_file_id) throw new AppError(t.errors.noFilesAttached, 400);

  const classes = await classesDAL.findByIds(class_ids);
  if (classes.length !== class_ids.length) throw new AppError(t.errors.classesNotFound, 400);

  const priority_id = await printRequestsDAL.getPriorityId(priority || 'normal');
  if (!priority_id) throw new AppError(t.errors.invalidPriority, 400);

  const status_id = await printRequestsDAL.getDefaultStatusId();
  const total_copies = calculateTotalCopies(classes);

  const requestId = await printRequestsDAL.create({
    teacher_id: teacherId, subject_id, priority_id, status_id,
    lesson_date, lesson_time, total_copies, notes,
  });

  const classData = classes.map((c) => ({ class_id: c.id, copies_count: c.student_count }));
  await printRequestsDAL.addClasses(requestId, classData);

  if (files && files.length) {
    for (const file of files) {
      await printRequestsDAL.addFile({
        print_request_id: requestId,
        original_name: file.originalname,
        stored_name: file.filename,
        file_path: file.path,
        file_size: file.size,
        mime_type: file.mimetype,
      });
    }
  }

  if (library_file_id) {
    const libFile = await libraryDAL.findById(parseInt(library_file_id));
    if (!libFile) throw new AppError(t.errors.fileNotFound, 404);
    if (libFile.teacher_id !== teacherId) throw new AppError(t.errors.fileAccessDenied, 403);
    const safeName = safeStoredName(libFile.stored_name);
    await printRequestsDAL.addFile({
      print_request_id: requestId,
      original_name: libFile.original_name,
      stored_name:   safeName,
      file_path:     safeName,
      file_size:     libFile.file_size,
      mime_type:     libFile.mime_type,
    });
  }

  const isUrgent = priority === 'urgent';
  await notificationsDAL.create({
    role_target: 'secretary',
    type:  isUrgent ? 'urgent_request' : 'print_request',
    title: t.notifications.printRequestTitle(isUrgent),
    content: t.notifications.printRequestBody(t.priority[priority || 'normal']),
    data: JSON.stringify({ entity_id: requestId, entity_type: 'print_request' }),
  });

  return printRequestsDAL.findById(requestId);
}

async function getMyRequests(teacherId, { page = 1, limit = 20 } = {}) {
  const { offset, limit: lim, page: p } = paginate(null, page, limit);
  const { rows, total } = await printRequestsDAL.findByTeacher(teacherId, { page: p, limit: lim, offset });
  return paginateResponse(rows, total, p, lim);
}

async function getAllRequests({ teacherId, priority, status, dateFrom, dateTo, page = 1, limit = 20 }) {
  const { offset, limit: lim, page: p } = paginate(null, page, limit);
  const { rows, total } = await printRequestsQueryDAL.findAll({
    teacherId, priority, status, dateFrom, dateTo, page: p, limit: lim, offset,
  });
  return paginateResponse(rows, total, p, lim);
}

async function updateStatus(requestId, status) {
  const request = await printRequestsDAL.findById(requestId);
  if (!request) throw new AppError(t.errors.printRequestNotFound, 404);
  await printRequestsDAL.updateStatus(requestId, status);
  return printRequestsDAL.findById(requestId);
}

async function getRequestById(requestId, requestingUser) {
  const request = await printRequestsDAL.findById(requestId);
  if (!request) throw new AppError(t.errors.printRequestNotFound, 404);
  if (TEACHER_ROLES.includes(requestingUser.role) && request.teacher_id !== requestingUser.id)
    throw new AppError(t.errors.accessDenied, 403);
  return request;
}

async function deleteRequest(requestId, userId, userRole) {
  const request = await printRequestsDAL.findById(requestId);
  if (!request) throw new AppError(t.errors.printRequestNotFound, 404);
  if (userRole === 'teacher' && request.teacher_id !== userId)
    throw new AppError(t.errors.accessDenied, 403);
  await printRequestsDAL.remove(requestId);
}

async function getHistory({ priority, dateFrom, dateTo, search, page = 1, limit = 20 }) {
  const { offset, limit: lim, page: p } = paginate(null, page, limit);
  const { rows, total } = await printRequestsQueryDAL.findHistory({ priority, dateFrom, dateTo, search, page: p, limit: lim, offset });
  return paginateResponse(rows, total, p, lim);
}

module.exports = {
  createPrintRequest, getMyRequests, getAllRequests, updateStatus,
  getRequestById, deleteRequest, getHistory,
};
