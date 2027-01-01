// Works out who teaches next year's classes, without touching the database.
// Teachers stay in their grade level: whoever has 9A this year is proposed for next year's 9A.
const KINDS = ['class', 'homeroom'];

const normalize = (name) => name.replace(/["'״׳\s]/g, '').toLowerCase();

function findSameClass(cls, groups) {
  const sameLevel = groups.filter((g) => g.name && g.gradeLevelId === cls.grade_level_id);
  return sameLevel.find((g) => g.name === cls.name) || sameLevel.find((g) => normalize(g.name) === normalize(cls.name));
}

function buildAssignments({ classes, groups, teachers, currentAssignments, assignmentChanges }) {
  const available = new Set(teachers.map((t) => t.id));
  const current = currentAssignments.filter((a) => available.has(a.teacher_id));
  const changes = assignmentChanges.filter((c) => available.has(c.teacher_id));
  const targetOf = new Map(classes.map((c) => [c.id, findSameClass(c, groups)]));

  const assignments = new Map(groups.map((group) => {
    const ofGroup = changes.filter((c) => group.planClassIds.includes(c.plan_class_id));
    const byKind = KINDS.map((kind) => {
      const suggested = new Set(current.filter((a) => a.kind === kind && targetOf.get(a.class_id) === group).map((a) => a.teacher_id));
      const ids = new Set(suggested);
      for (const c of ofGroup.filter((change) => change.kind === kind)) {
        if (c.action === 'add') ids.add(c.teacher_id);
        else ids.delete(c.teacher_id);
      }
      return [kind, { suggested, teacherIds: [...ids].sort((a, b) => a - b) }];
    });
    return [group, Object.fromEntries(byKind)];
  }));

  // This year's class has no counterpart next year, and nobody chose another one for the teacher.
  const placedByHand = new Set(changes.filter((c) => c.action === 'add').map((c) => `${c.kind}|${c.teacher_id}`));
  const unplaced = current.filter((a) => !targetOf.get(a.class_id) && !placedByHand.has(`${a.kind}|${a.teacher_id}`));

  return { assignments, unplaced };
}

// Only teachers whose homeroom status really changes get another role.
function roleChanges({ teachers, currentAssignments, assignments }) {
  const before = new Set(currentAssignments.filter((a) => a.kind === 'homeroom').map((a) => a.teacher_id));
  const after = new Set([...assignments.values()].flatMap((a) => a.homeroom.teacherIds));
  const idsOf = (test) => teachers.filter(test).map((t) => t.id);
  return {
    Educator: idsOf((t) => after.has(t.id) && t.role !== 'Educator'),
    teacher: idsOf((t) => before.has(t.id) && !after.has(t.id) && t.role !== 'teacher'),
  };
}

module.exports = { buildAssignments, roleChanges };
