import { schoolYearsApi } from '../../api/schoolYearsApi';
import t from '../../locales/he';

const text = t.schoolYear;
const KINDS = ['homeroom', 'class'];

function TeacherCell({ row, kind, teachers, run, busy }) {
  const assigned = row[kind];
  const free = teachers.filter((x) => !assigned.some((a) => a.id === x.id));
  const set = (teacherId, value) => run(() => schoolYearsApi.setAssignment(row.class_id, teacherId, { kind, assigned: value }));

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {assigned.map((x) => (
        <span key={x.id} title={x.suggested ? undefined : text.addedByHand}
          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs ${x.suggested ? 'bg-gray-100 text-gray-800' : 'bg-blue-100 text-blue-900'}`}>
          {x.name}
          <button type="button" disabled={busy} onClick={() => set(x.id, false)} aria-label={text.removeTeacher[kind](x.name, row.name)}
            className="text-gray-500 hover:text-red-700">✕</button>
        </span>
      ))}
      <select value="" disabled={busy || !free.length} onChange={(e) => set(Number(e.target.value), true)}
        aria-label={text.addTeacherTo[kind](row.name)} className="input w-28 py-1 text-xs">
        <option value="">{text.addTeacher[kind]}</option>
        {free.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
      </select>
    </div>
  );
}

function Unplaced({ unplaced }) {
  return (
    <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 text-sm text-amber-900">
      <p className="font-medium">{text.unplacedTitle}</p>
      <ul className="list-disc ps-5 mt-1 space-y-0.5">
        {[...new Set(unplaced.map((u) => u.class_name))].map((name) => (
          <li key={name}>
            {name}: {KINDS.map((kind) => [kind, unplaced.filter((u) => u.class_name === name && u.kind === kind)])
              .filter(([, list]) => list.length)
              .map(([kind, list]) => `${text.teachersOf[kind]} – ${list.map((u) => u.name).join(', ')}`).join(' · ')}
          </li>
        ))}
      </ul>
      <p className="mt-2">{text.unplacedHint}</p>
    </div>
  );
}

export default function AssignmentsCard({ plan, run, busy }) {
  return (
    <section className="card p-5 space-y-4">
      <div>
        <h3 className="font-semibold text-gray-900">{text.assignmentsTitle}</h3>
        <p className="text-sm text-gray-500 mt-0.5">{text.assignmentsHint}</p>
      </div>
      {plan.unplaced.length > 0 && <Unplaced unplaced={plan.unplaced} />}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-gray-500 border-b border-gray-100">
              {[text.newName, ...KINDS.map((k) => text.teachersOf[k])].map((h) => (
                <th key={h} className="text-start font-medium px-3 py-2">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {plan.assignments.map((row) => (
              <tr key={row.class_id}>
                <td className="px-3 py-2 font-medium text-gray-900 whitespace-nowrap">{row.name}</td>
                {KINDS.map((kind) => (
                  <td key={kind} className="px-3 py-2"><TeacherCell row={row} kind={kind} teachers={plan.teachers} run={run} busy={busy} /></td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
