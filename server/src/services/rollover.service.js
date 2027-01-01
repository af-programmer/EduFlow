const { pool } = require('../config/db');
const plansDAL = require('../dal/rolloverPlans.dal');
const executionDAL = require('../dal/rolloverExecution.dal');
const assignmentsDAL = require('../dal/rolloverAssignments.dal');
const schoolYearsDAL = require('../dal/schoolYears.dal');
const notificationsDAL = require('../dal/notifications.dal');
const { buildPlan } = require('./rolloverPlan.builder');
const { nextClassName } = require('../utils/nextClassName');
const { schoolYearLabel } = require('../utils/hebrewYear');
const { inTransaction } = require('../utils/inTransaction');
const AppError = require('../utils/AppError');
const t = require('../locales/he');

const YEARS_AHEAD = 5;

// Every class moves up a level, except the top level, which graduates.
async function addMissingClasses(planId, levels, classes, planClasses, conn) {
  const planned = new Set(planClasses.map((c) => c.source_class_id));
  let added = false;
  for (const cls of classes) {
    const from = levels.findIndex((l) => l.id === cls.grade_level_id);
    const next = levels[from + 1];
    if (!next || planned.has(cls.id)) continue;
    const name = nextClassName(cls.name, levels[from].code, next.code) || '';
    await plansDAL.addClass(planId, { source_class_id: cls.id, grade_level_id: next.id, name }, conn);
    added = true;
  }
  return added;
}

async function loadPlan(plan, conn = pool, { lock = false } = {}) {
  const levels = await executionDAL.getGradeLevels(conn);
  const students = await executionDAL.getCurrentStudents(conn, { lock });
  const classes = await executionDAL.getCurrentClasses(conn);
  let planClasses = await plansDAL.getClasses(plan.id, conn);
  if (await addMissingClasses(plan.id, levels, classes, planClasses, conn)) planClasses = await plansDAL.getClasses(plan.id, conn);
  const exceptions = await plansDAL.getStudents(plan.id, conn);
  const teachers = await assignmentsDAL.getAvailableTeachers(conn, { lock });
  const currentAssignments = await assignmentsDAL.getCurrent(conn);
  const assignmentChanges = await assignmentsDAL.getChanges(plan.id, conn);

  const graduationYear = plan.from_start_year + 1;
  const sameName = plan.cohort_name && await schoolYearsDAL.findCohortByName(plan.cohort_name, conn);
  const cohortTaken = Boolean(sameName && sameName.graduation_year !== graduationYear);

  const data = {
    plan, levels, students, classes, planClasses, exceptions, cohortTaken, teachers, currentAssignments, assignmentChanges,
  };
  return { ...data, ...buildPlan(data) };
}

function presentAssignments({ levels, classes, teachers, groups, assignments, unplaced }) {
  const levelLabel = new Map(levels.map((l) => [l.id, l.label]));
  const teacherName = new Map(teachers.map((x) => [x.id, x.name]));
  const className = new Map(classes.map((c) => [c.id, c.name]));
  const list = ({ teacherIds, suggested }) => teacherIds.map((id) => ({ id, name: teacherName.get(id), suggested: suggested.has(id) }));
  return {
    teachers: teachers.map(({ id, name }) => ({ id, name })),
    assignments: groups.filter((g) => g.name).map((g) => ({
      class_id: g.planClassIds[0],
      name: g.name,
      level: levelLabel.get(g.gradeLevelId),
      class: list(assignments.get(g).class),
      homeroom: list(assignments.get(g).homeroom),
    })),
    unplaced: unplaced.map((a) => ({
      teacher_id: a.teacher_id, name: teacherName.get(a.teacher_id), kind: a.kind, class_name: className.get(a.class_id),
    })),
  };
}

function present(loaded) {
  const { plan, levels, classes, planClasses, students, placements, groupOf } = loaded;
  const levelLabel = new Map(levels.map((l) => [l.id, l.label]));
  const classById = new Map(classes.map((c) => [c.id, c]));
  const topLevelId = levels.at(-1)?.id;

  return {
    id: plan.id,
    status: plan.status,
    cohort_name: plan.cohort_name,
    to_start_year: plan.to_start_year,
    to_label: schoolYearLabel(plan.to_start_year),
    year_options: Array.from({ length: YEARS_AHEAD }, (_, i) => plan.from_start_year + 1 + i)
      .map((y) => ({ value: y, label: schoolYearLabel(y) })),
    levels: levels.map(({ id, label }) => ({ id, label })),
    classes: planClasses.map((c) => ({
      id: c.id,
      name: c.name,
      level_id: c.grade_level_id,
      level: levelLabel.get(c.grade_level_id),
      source_name: classById.get(c.source_class_id)?.name ?? null,
      student_count: groupOf.get(c.id).studentCount,
      merged: Boolean(c.name) && groupOf.get(c.id).planClassIds.length > 1,
    })),
    graduating_classes: classes.filter((c) => c.grade_level_id === topLevelId).map(({ id, name, student_count }) => ({ id, name, student_count })),
    students: students.map((s) => ({ id: s.id, name: s.name, student_number: s.student_number, class_name: classById.get(s.class_id).name })),
    exceptions: placements.filter((p) => p.exception).map((p) => ({
      student_id: p.student.id,
      name: p.student.name,
      class_name: p.current.name,
      outcome: p.outcome,
      target_name: p.target?.name ?? null,
      note: p.exception.note,
    })),
    ...presentAssignments(loaded),
    summary: loaded.summary,
    problems: loaded.problems,
    fingerprint: loaded.fingerprint,
  };
}

async function getUndoInfo(year) {
  const plan = await plansDAL.findExecutedInto(year.start_year);
  if (!plan) return null;
  const counts = await executionDAL.countNewData(year.id, plan.id);
  return {
    executed_at: plan.executed_at,
    approved_by: plan.approved_by_name,
    from_label: schoolYearLabel(plan.from_start_year),
    blocked_by: t.rollover.undoBlockers(counts),
    assignments: counts.assignments,
  };
}

async function getOverview() {
  const year = await schoolYearsDAL.findActive();
  const plan = await plansDAL.findOpen();
  return {
    current_label: schoolYearLabel(year.start_year),
    plan: plan ? present(await loadPlan(plan)) : null,
    undo: plan ? null : await getUndoInfo(year),
  };
}

async function requireOpenPlan(conn) {
  const plan = await plansDAL.findOpen(conn);
  if (!plan) throw new AppError(t.rollover.noPlan, 404);
  return plan;
}

async function createPlan(userId) {
  await inTransaction(async (conn) => {
    const year = await schoolYearsDAL.findActive(conn, { lock: true }); // one draft at a time
    if (await plansDAL.findOpen(conn)) throw new AppError(t.rollover.planExists, 409);
    await plansDAL.create({ fromStartYear: year.start_year, toStartYear: year.start_year + 1, userId }, conn);
  });
  return getOverview();
}

// A change by the secretary after submitting takes the plan back to a draft, so it has to be submitted again.
async function editPlan(user, change) {
  const plan = await requireOpenPlan();
  await change(plan);
  if (plan.status === 'pending' && user.role !== 'admin') await plansDAL.setStatus(plan.id, 'draft');
  return getOverview();
}

const updateSettings = (user, settings) => editPlan(user, async (plan) => {
  const { from_start_year: from } = plan;
  if (settings.to_start_year <= from || settings.to_start_year > from + YEARS_AHEAD) throw new AppError(t.rollover.invalidYear, 400);
  await plansDAL.updateSettings(plan.id, settings);
});

const addClass = (user, cls) => editPlan(user, async (plan) => {
  const levels = await executionDAL.getGradeLevels();
  if (!levels.some((l) => l.id === cls.grade_level_id)) throw new AppError(t.rollover.levelNotFound, 404);
  await plansDAL.addClass(plan.id, cls);
});

const renameClass = (user, id, name) => editPlan(user, (plan) => plansDAL.renameClass(plan.id, id, name));

const removeClass = (user, id) => editPlan(user, async (plan) => {
  const inUse = (await plansDAL.getStudents(plan.id)).some((s) => s.target_class_id === id);
  if (inUse) throw new AppError(t.rollover.classInUse, 409);
  if (!(await plansDAL.removeAddedClass(plan.id, id))) throw new AppError(t.errors.classNotFound, 404);
});

const setStudent = (user, studentId, exception) => editPlan(user, async (plan) => {
  const students = await executionDAL.getCurrentStudents();
  if (!students.some((s) => s.id === studentId)) throw new AppError(t.errors.studentNotFound, 404);
  if (exception.action === 'place') {
    const targets = await plansDAL.getClasses(plan.id);
    if (!targets.some((c) => c.id === exception.target_class_id)) throw new AppError(t.errors.classNotFound, 404);
  }
  await plansDAL.saveStudent(plan.id, studentId, exception);
});

const clearStudent = (user, studentId) => editPlan(user, (plan) => plansDAL.removeStudent(plan.id, studentId));

// Only a difference from the proposal is stored, so the rest keeps following the current year.
const setAssignment = (user, classId, teacherId, { kind, assigned }) => editPlan(user, async (plan) => {
  const { groupOf, assignments, teachers } = await loadPlan(plan);
  const group = groupOf.get(classId);
  if (!group?.name) throw new AppError(t.errors.classNotFound, 404);
  if (!teachers.some((x) => x.id === teacherId)) throw new AppError(t.rollover.teacherUnavailable, 404);
  const suggested = assignments.get(group)[kind].suggested.has(teacherId);
  await inTransaction(async (conn) => {
    await assignmentsDAL.clearChange(group.planClassIds, teacherId, kind, conn);
    if (assigned === suggested) return;
    await assignmentsDAL.saveChange({ planClassId: group.planClassIds[0], teacherId, kind, action: assigned ? 'add' : 'remove' }, conn);
  });
});

async function cancelPlan() {
  const plan = await requireOpenPlan();
  await plansDAL.setStatus(plan.id, 'cancelled');
  return getOverview();
}

async function submitPlan() {
  const plan = await requireOpenPlan();
  const { problems } = await loadPlan(plan);
  if (problems.length) throw new AppError(problems.join(' '), 400);
  await plansDAL.setStatus(plan.id, 'pending');
  const notification = {
    type: 'rollover', title: t.rollover.submittedTitle, content: t.rollover.submittedBody(schoolYearLabel(plan.to_start_year)),
  };
  await notificationsDAL.create({ role_target: 'admin', ...notification });
  return { overview: await getOverview(), notification };
}

async function nameCohort(graduationYear, name) {
  if (!(await schoolYearsDAL.hasGraduates(graduationYear))) throw new AppError(t.rollover.noGraduatesInYear, 404);
  const sameName = await schoolYearsDAL.findCohortByName(name);
  if (sameName && sameName.graduation_year !== graduationYear) throw new AppError(t.rollover.cohortTaken(name), 409);
  await schoolYearsDAL.saveCohort(graduationYear, name);
}

module.exports = {
  getOverview, createPlan, cancelPlan, submitPlan, updateSettings, addClass, renameClass, removeClass,
  setStudent, clearStudent, setAssignment, nameCohort, loadPlan, requireOpenPlan,
};
