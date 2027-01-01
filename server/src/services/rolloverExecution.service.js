const plansDAL = require('../dal/rolloverPlans.dal');
const executionDAL = require('../dal/rolloverExecution.dal');
const assignmentsDAL = require('../dal/rolloverAssignments.dal');
const schoolYearsDAL = require('../dal/schoolYears.dal');
const approvalService = require('./approval.service');
const { roleChanges } = require('./rolloverAssignments.builder');
const { loadPlan, requireOpenPlan, getOverview } = require('./rollover.service');
const { inTransaction } = require('../utils/inTransaction');
const AppError = require('../utils/AppError');
const t = require('../locales/he');

function assertReady({ problems, fingerprint }, approvedFingerprint) {
  if (problems.length) throw new AppError(problems.join(' '), 400);
  if (fingerprint !== approvedFingerprint) throw new AppError(t.rollover.changedSinceViewed, 409);
}

const idsWith = (placements, outcome) => placements.filter((p) => p.outcome === outcome).map((p) => p.student.id);

// Closes the current year and opens the next one. Classes, grades and requests of the old year stay as they are.
async function execute(userId, { password, otp, fingerprint }) {
  assertReady(await loadPlan(await requireOpenPlan()), fingerprint);
  await approvalService.verify(userId, { password, otp });

  await inTransaction(async (conn) => {
    const year = await schoolYearsDAL.findActive(conn, { lock: true });
    const plan = await requireOpenPlan(conn);
    const loaded = await loadPlan(plan, conn, { lock: true });
    assertReady(loaded, fingerprint); // someone may have edited it in the meantime
    const { placements, groups, summary } = loaded;

    await executionDAL.recordEnrollments(
      placements.map((p) => [p.student.id, year.id, p.current.id, p.outcome, p.exception?.note ?? null, plan.id]), conn
    );
    await executionDAL.closeClasses(plan.id, conn);
    await schoolYearsDAL.close(year.id, conn);
    const newYearId = await schoolYearsDAL.open(plan.to_start_year, conn);

    for (const group of groups) {
      const { name, gradeLevelId, studentIds, studentCount } = group;
      const classId = await executionDAL.createClass({ name, gradeLevelId, schoolYearId: newYearId, studentCount }, conn);
      await executionDAL.moveStudents(studentIds, classId, conn);
      for (const [kind, { teacherIds }] of Object.entries(loaded.assignments.get(group))) {
        await assignmentsDAL.assign(kind, classId, teacherIds, conn);
      }
    }
    await assignmentsDAL.recordRoles(plan.id, conn);
    for (const [role, teacherIds] of Object.entries(roleChanges(loaded))) await assignmentsDAL.setRole(teacherIds, role, conn);

    const graduationYear = plan.from_start_year + 1;
    await executionDAL.deactivateStudents(idsWith(placements, 'graduated'), graduationYear, conn);
    await executionDAL.deactivateStudents(idsWith(placements, 'left'), null, conn);
    if (summary.graduated) await schoolYearsDAL.saveCohort(graduationYear, plan.cohort_name, conn);
    await plansDAL.markExecuted(plan.id, userId, conn);
  });
  return getOverview();
}

// Puts everything back as it was and returns the plan to a draft, so it can be corrected and approved again.
async function undo(userId, { password, otp }) {
  const check = async (conn) => {
    const year = await schoolYearsDAL.findActive(conn, { lock: Boolean(conn) });
    const plan = await plansDAL.findExecutedInto(year.start_year, conn);
    if (!plan) throw new AppError(t.rollover.nothingToUndo, 404);
    if (await plansDAL.findOpen(conn)) throw new AppError(t.rollover.planExists, 409);
    const blockers = t.rollover.undoBlockers(await executionDAL.countNewData(year.id, plan.id, conn));
    if (blockers) throw new AppError(t.rollover.undoBlocked(blockers), 409);
    return { year, plan };
  };

  await check();
  await approvalService.verify(userId, { password, otp });

  await inTransaction(async (conn) => {
    const { year, plan } = await check(conn);
    await executionDAL.restoreStudents(plan.id, conn);
    await executionDAL.restoreClasses(plan.id, year.id, conn); // this year's assignments go with their classes
    await assignmentsDAL.restoreRoles(plan.id, conn);
    await schoolYearsDAL.remove(year.id, conn);
    await schoolYearsDAL.reopen(plan.from_start_year, conn);
    await schoolYearsDAL.removeUnusedCohort(plan.from_start_year + 1, conn);
    await plansDAL.setStatus(plan.id, 'draft', conn);
  });
  return getOverview();
}

module.exports = { execute, undo };
