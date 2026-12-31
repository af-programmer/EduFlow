const classesDAL = require('../dal/classes.dal');
const teacherAssignmentsDAL = require('../dal/teacherAssignments.dal');
const AppError = require('../utils/AppError');
const { hebrewYear, schoolYearLabel } = require('../utils/hebrewYear');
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

// Students can only be placed in a class of the current year.
async function assertCurrentClass(classId) {
  const [cls] = await classesDAL.findByIds([Number(classId)]);
  if (!cls) throw new AppError(t.errors.classNotFound, 400);
}

async function createStudent(data) {
  await assertCurrentClass(data.class_id);
  const id = await classesDAL.createStudent(data);
  return classesDAL.findStudentById(id);
}

async function updateStudent(studentId, data) {
  const student = await classesDAL.findStudentById(studentId);
  if (!student) throw new AppError(t.errors.studentNotFound, 404);
  if (data.class_id !== undefined && Number(data.class_id) !== student.class_id) await assertCurrentClass(data.class_id);
  await classesDAL.updateStudent(studentId, data);
  return classesDAL.findStudentById(studentId);
}

async function deleteStudent(studentId) {
  const student = await classesDAL.findStudentById(studentId);
  if (!student) throw new AppError(t.errors.studentNotFound, 404);
  await classesDAL.deleteStudent(studentId);
}

async function getArchivedGrades(studentId) {
  const grades = await classesDAL.getArchivedGrades(studentId);
  return grades.map((g) => ({ ...g, academic_year: hebrewYear(Number(g.start_year)) }));
}

async function getFormerStudents() {
  const students = await classesDAL.getFormerStudents();
  return students.map(({ left_start_year, ...s }) => ({
    ...s,
    left_in: s.graduation_year || !left_start_year ? null : schoolYearLabel(left_start_year),
  }));
}

module.exports = {
  getAllClasses, getClassWithStudents, getTeacherClassIds,
  getStudentsByClass, getStudentById, createStudent, updateStudent, deleteStudent,
  getArchivedGrades, getFormerStudents,
};
