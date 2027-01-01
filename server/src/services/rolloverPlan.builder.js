// Works out what a plan would do, without touching the database.
// The preview, the checks and the execution all use this one calculation.
const crypto = require('crypto');
const { buildAssignments } = require('./rolloverAssignments.builder');
const t = require('../locales/he');

function outcomeOf(levelIndex, targetIndex) {
  if (targetIndex > levelIndex) return 'promoted';
  return targetIndex === levelIndex ? 'stayed' : 'moved';
}

function placeStudents({ levels, classes, planClasses, students, exceptions }) {
  const levelIndex = new Map(levels.map((l, i) => [l.id, i]));
  const classById = new Map(classes.map((c) => [c.id, c]));
  const targetById = new Map(planClasses.map((c) => [c.id, c]));
  const targetBySource = new Map(planClasses.filter((c) => c.source_class_id).map((c) => [c.source_class_id, c]));
  const exceptionByStudent = new Map(exceptions.map((e) => [e.student_id, e]));

  return students.map((student) => {
    const current = classById.get(student.class_id);
    const exception = exceptionByStudent.get(student.id) || null;
    const base = { student, current, exception, target: null };
    if (exception?.action === 'left') return { ...base, outcome: 'left' };

    const target = exception ? targetById.get(exception.target_class_id) : targetBySource.get(current.id);
    if (!target) return { ...base, outcome: 'graduated' };
    return { ...base, target, outcome: outcomeOf(levelIndex.get(current.grade_level_id), levelIndex.get(target.grade_level_id)) };
  });
}

// Plan classes that share a name and a level become one class.
function groupTargets(planClasses, classes, students, placements) {
  const headcount = new Map();
  students.forEach((s) => headcount.set(s.class_id, (headcount.get(s.class_id) || 0) + 1));
  // Students counted for the class but not entered one by one move up with it.
  const unlisted = new Map(classes.map((c) => [c.id, Math.max(0, c.student_count - (headcount.get(c.id) || 0))]));

  const groups = new Map();
  const groupOf = new Map();
  for (const c of planClasses) {
    const key = `${c.grade_level_id}|${c.name}`;
    if (!groups.has(key)) groups.set(key, { name: c.name, gradeLevelId: c.grade_level_id, planClassIds: [], studentIds: [], studentCount: 0 });
    const group = groups.get(key);
    group.planClassIds.push(c.id);
    group.studentCount += unlisted.get(c.source_class_id) || 0;
    groupOf.set(c.id, group);
  }
  for (const { student, target } of placements) {
    if (!target) continue;
    const group = groupOf.get(target.id);
    group.studentIds.push(student.id);
    group.studentCount += 1;
  }
  return { groups: [...groups.values()], groupOf };
}

function findProblems({ plan, groups, planClasses, classes, summary, cohortTaken }) {
  const problems = [];
  const sourceName = new Map(classes.map((c) => [c.id, c.name]));
  planClasses.filter((c) => !c.name).forEach((c) => problems.push(t.rollover.classNeedsName(sourceName.get(c.source_class_id))));

  const names = groups.map((g) => g.name.toLowerCase()).filter(Boolean);
  new Set(names.filter((n, i) => names.indexOf(n) !== i)).forEach((n) => problems.push(t.rollover.nameInTwoLevels(n.toUpperCase())));

  if (summary.graduated && !plan.cohort_name) problems.push(t.rollover.cohortMissing);
  if (cohortTaken) problems.push(t.rollover.cohortTaken(plan.cohort_name));
  if (!classes.length) problems.push(t.rollover.noClasses);
  return problems;
}

function buildPlan(data) {
  const { plan, planClasses, classes, students } = data;
  const placements = placeStudents(data);
  const { groups, groupOf } = groupTargets(planClasses, classes, students, placements);

  const { assignments, unplaced } = buildAssignments({ ...data, groups });

  const summary = { promoted: 0, stayed: 0, moved: 0, left: 0, graduated: 0 };
  placements.forEach((p) => { summary[p.outcome] += 1; });

  // Identifies exactly what the manager saw, so that nothing else can be executed.
  const fingerprint = crypto.createHash('sha256').update(JSON.stringify([
    plan.id, plan.to_start_year, plan.cohort_name,
    groups.map((g) => [g.gradeLevelId, g.name, g.studentCount, assignments.get(g).class.teacherIds, assignments.get(g).homeroom.teacherIds]),
    placements.map((p) => [p.student.id, p.current.id, p.outcome, p.target?.id ?? null]).sort((a, b) => a[0] - b[0]),
  ])).digest('hex');

  return { placements, groups, groupOf, assignments, unplaced, summary, fingerprint, problems: findProblems({ ...data, groups, summary }) };
}

module.exports = { buildPlan };
