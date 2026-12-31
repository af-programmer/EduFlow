const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { pool } = require('../config/db');
const classesDAL = require('../dal/classes.dal');
const teacherAssignmentsDAL = require('../dal/teacherAssignments.dal');
const usersDAL = require('../dal/users.dal');
const AppError = require('../utils/AppError');
const { sendOtpEmail } = require('../config/mailer');
const t = require('../locales/he');

async function getAllClasses() {
  return classesDAL.findAll();
}

async function getClassWithStudents(id) {
  const cls = await classesDAL.findById(id);
  if (!cls) throw new AppError(t.errors.classNotFound, 404);
  const students = await classesDAL.getStudentsByClass(cls.id);
  return { ...cls, students };
}

async function getTeacherClassIds(userId) {
  return Promise.all([
    teacherAssignmentsDAL.getHomeroomClasses(userId),
    teacherAssignmentsDAL.getTeacherClasses(userId),
  ]);
}

async function getStudentsByClass(classId) {
  return classesDAL.getStudentsByClass(classId);
}

async function getStudentById(studentId) {
  const student = await classesDAL.findStudentById(studentId);
  if (!student) throw new AppError(t.errors.studentNotFound, 404);
  return student;
}

async function createStudent(data) {
  const id = await classesDAL.createStudent(data);
  return classesDAL.findStudentById(id);
}

async function updateStudent(studentId, data) {
  const student = await classesDAL.findStudentById(studentId);
  if (!student) throw new AppError(t.errors.studentNotFound, 404);
  await classesDAL.updateStudent(studentId, data);
  return classesDAL.findStudentById(studentId);
}

async function deleteStudent(studentId) {
  const student = await classesDAL.findStudentById(studentId);
  if (!student) throw new AppError(t.errors.studentNotFound, 404);
  await classesDAL.deleteStudent(studentId);
}

async function getRolloverPreview() {
  return classesDAL.getRolloverPreview();
}

async function generateOtp(userId) {
  const user = await usersDAL.findById(userId);
  if (!user) throw new AppError(t.errors.userNotFound, 404);
  const otp = String(crypto.randomInt(100000, 1000000));
  const otpHash = crypto.createHash('sha256').update(otp).digest('hex');
  const expiresAt = new Date(Date.now() + 5 * 60 * 1000);
  await classesDAL.createOtp(userId, otpHash, expiresAt);
  await sendOtpEmail(user.email, user.name, otp);
}

async function executeRollover(userId, otp, password, newYearClasses) {
  // Verify OTP
  const otpHash = crypto.createHash('sha256').update(String(otp)).digest('hex');
  const otpValid = await classesDAL.validateAndConsumeOtp(userId, otpHash);
  if (!otpValid) throw new AppError(t.errors.otpInvalid, 403);

  // Verify admin password
  const hash = await usersDAL.findPasswordHash(userId);
  if (!hash) throw new AppError(t.errors.userNotFound, 404);
  const passwordMatch = await bcrypt.compare(String(password), hash);
  if (!passwordMatch) throw new AppError(t.errors.wrongPassword, 403);

  const levels = await classesDAL.getGradeLevelsOrdered();
  if (levels.length < 2) throw new AppError(t.errors.notEnoughLevels, 400);

  const currentYear = new Date().getFullYear();
  const currentAcademicYear = `${currentYear - 1}-${currentYear}`;
  const newAcademicYear = `${currentYear}-${currentYear + 1}`;
  const topLevel = levels[levels.length - 1];

  const conn = await pool.getConnection();
  await conn.beginTransaction();
  try {
    // 1. Archive all current grades before deleting
    await classesDAL.archiveGrades(currentAcademicYear, conn);

    // 2. Graduate top-level students
    await classesDAL.graduateTopYear(topLevel.id, currentYear, conn);

    // 3. Deactivate top-level classes (students remain linked for history)
    await classesDAL.deactivateTopLevelClasses(topLevel.id, conn);

    // 4. Promote classes from bottom up (names updated: 9A→10A, etc.)
    for (let i = levels.length - 2; i >= 0; i--) {
      await classesDAL.promoteClasses(levels[i].id, levels[i + 1].id, newAcademicYear, conn);
    }

    // 5. Create new empty classes for the first grade level
    const firstLevel = levels[0];
    const count = Number((newYearClasses && newYearClasses[firstLevel.id]) || 0);
    if (!Number.isInteger(count) || count < 0 || count > 26) throw new AppError(t.errors.invalidClassCount, 400);
    if (count > 0) {
      await classesDAL.createNewYearClasses(firstLevel.id, count, newAcademicYear, conn);
    }

    // 6. Clear year data (messages, notifications, print requests, grades)
    await classesDAL.clearYearData(conn);

    // 7. Clear teacher assignments
    await classesDAL.clearTeacherAssignments(conn);

    await conn.commit();
    return { success: true, newAcademicYear };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

async function getArchivedGrades(studentId) {
  return classesDAL.getArchivedGrades(studentId);
}

async function getGraduates() {
  return classesDAL.getGraduates();
}

module.exports = {
  getAllClasses, getClassWithStudents, getTeacherClassIds,
  getStudentsByClass, getStudentById, createStudent, updateStudent, deleteStudent,
  getRolloverPreview, generateOtp, executeRollover, getArchivedGrades, getGraduates,
};
