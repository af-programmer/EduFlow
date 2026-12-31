import { useMemo, useState } from 'react';
import Button from '../common/Button';
import { schoolYearsApi } from '../../api/schoolYearsApi';
import t from '../../locales/he';

const text = t.schoolYear;
const LEFT = 'left';
const EMPTY = { className: '', studentId: '', target: '', note: '' };

export default function ExceptionsCard({ plan, run }) {
  const [form, setForm] = useState(EMPTY);
  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const classNames = useMemo(() => [...new Set(plan.students.map((s) => s.class_name))], [plan.students]);
  const students = plan.students.filter((s) => s.class_name === form.className);

  const save = async (e) => {
    e.preventDefault();
    const data = form.target === LEFT
      ? { action: LEFT, note: form.note }
      : { action: 'place', target_class_id: Number(form.target), note: form.note };
    if (await run(() => schoolYearsApi.setStudent(form.studentId, data))) setForm({ ...EMPTY, className: form.className });
  };

  return (
    <section className="card p-5 space-y-4">
      <div>
        <h3 className="font-semibold text-gray-900">{text.exceptionsTitle}</h3>
        <p className="text-sm text-gray-500 mt-0.5">{text.exceptionsHint}</p>
      </div>

      <form onSubmit={save} className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
        <label className="text-sm text-gray-600">{text.currentClass}
          <select value={form.className} onChange={(e) => setForm({ ...EMPTY, className: e.target.value })} className="input mt-1 text-sm">
            <option value="">{t.classes.select}</option>
            {classNames.map((n) => <option key={n}>{n}</option>)}
          </select>
        </label>
        <label className="text-sm text-gray-600">{text.student}
          <select value={form.studentId} onChange={set('studentId')} disabled={!form.className} className="input mt-1 text-sm">
            <option value="">{text.selectStudent}</option>
            {students.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </label>
        <label className="text-sm text-gray-600">{text.whatHappens}
          <select value={form.target} onChange={set('target')} disabled={!form.studentId} className="input mt-1 text-sm">
            <option value="">{text.selectTarget}</option>
            <option value={LEFT}>{text.outcomes.left}</option>
            {plan.levels.map((l) => (
              <optgroup key={l.id} label={l.label}>
                {plan.classes.filter((c) => c.level_id === l.id && c.name)
                  .map((c) => <option key={c.id} value={c.id}>{text.toClass(c.name)}</option>)}
              </optgroup>
            ))}
          </select>
        </label>
        <label className="text-sm text-gray-600">{text.note}
          <input value={form.note} onChange={set('note')} maxLength={255} className="input mt-1 text-sm" />
        </label>
        <Button type="submit" variant="secondary" disabled={!form.studentId || !form.target}>{text.addException}</Button>
      </form>

      {plan.exceptions.length > 0 && (
        <ul className="divide-y divide-gray-50 border-t border-gray-100">
          {plan.exceptions.map((e) => (
            <li key={e.student_id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2.5 text-sm">
              <span className="font-medium text-gray-900">{e.name}</span>
              <span className="text-gray-500">{e.class_name}</span>
              <span className="text-gray-700">
                {text.outcomes[e.outcome]}{e.target_name && ` ← ${e.target_name}`}
              </span>
              {e.note && <span className="text-gray-400">{e.note}</span>}
              <button onClick={() => run(() => schoolYearsApi.clearStudent(e.student_id))}
                className="ms-auto text-xs text-red-600 hover:text-red-800">{text.removeException}</button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
