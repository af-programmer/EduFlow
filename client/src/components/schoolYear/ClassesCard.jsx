import { useEffect, useState } from 'react';
import clsx from 'clsx';
import Button from '../common/Button';
import { schoolYearsApi } from '../../api/schoolYearsApi';
import t from '../../locales/he';

const text = t.schoolYear;

function NameInput({ cls, run }) {
  const [name, setName] = useState(cls.name);
  useEffect(() => setName(cls.name), [cls.name]);

  const save = async () => {
    const trimmed = name.trim();
    if (!trimmed) return setName(cls.name);
    if (trimmed !== cls.name && !(await run(() => schoolYearsApi.renameClass(cls.id, trimmed)))) setName(cls.name);
  };

  return (
    <input value={name} onChange={(e) => setName(e.target.value)} onBlur={save}
      onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
      maxLength={50} aria-label={text.newNameFor(cls.source_name || cls.name)} placeholder={text.nameMissing}
      className={clsx('input w-32 py-1.5 text-sm', !cls.name && 'border-red-400')} />
  );
}

export default function ClassesCard({ plan, run }) {
  const [levelId, setLevelId] = useState(plan.levels[0]?.id ?? '');
  const [name, setName] = useState('');

  const add = async (e) => {
    e.preventDefault();
    if (await run(() => schoolYearsApi.addClass({ name: name.trim(), grade_level_id: Number(levelId) }))) setName('');
  };

  return (
    <section className="card p-5 space-y-4">
      <div>
        <h3 className="font-semibold text-gray-900">{text.classesTitle}</h3>
        <p className="text-sm text-gray-500 mt-0.5">{text.classesHint}</p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-gray-500 border-b border-gray-100">
              {[text.currentClass, text.nextLevel, text.newName, t.students.students, ''].map((h, i) => (
                <th key={i} className="text-start font-medium px-3 py-2">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {plan.classes.map((c) => (
              <tr key={c.id}>
                <td className="px-3 py-2 font-medium text-gray-900">{c.source_name ?? <span className="text-gray-400">{text.newClass}</span>}</td>
                <td className="px-3 py-2 text-gray-600 whitespace-nowrap">← {c.level}</td>
                <td className="px-3 py-2"><NameInput cls={c} run={run} /></td>
                <td className="px-3 py-2 text-gray-600">{c.student_count}</td>
                <td className="px-3 py-2 text-xs">
                  {c.merged && <span className="text-amber-700">{text.merged}</span>}
                  {c.source_name === null && (
                    <button onClick={() => run(() => schoolYearsApi.removeClass(c.id))} className="text-red-600 hover:text-red-800 ms-2">
                      {t.common.delete}
                    </button>
                  )}
                </td>
              </tr>
            ))}
            {plan.graduating_classes.map((c) => (
              <tr key={`top-${c.id}`} className="bg-green-50/60">
                <td className="px-3 py-2 font-medium text-gray-900">{c.name}</td>
                <td className="px-3 py-2 text-green-700" colSpan={2}>🎓 {text.graduating}</td>
                <td className="px-3 py-2 text-gray-600" colSpan={2}>{c.student_count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <form onSubmit={add} className="flex flex-wrap items-end gap-3 border-t border-gray-100 pt-4">
        <label className="text-sm text-gray-600">{text.addClassLevel}
          <select value={levelId} onChange={(e) => setLevelId(e.target.value)} className="input mt-1 text-sm">
            {plan.levels.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}
          </select>
        </label>
        <label className="text-sm text-gray-600">{text.newName}
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={50} className="input mt-1 w-32 text-sm" />
        </label>
        <Button type="submit" variant="secondary" disabled={!name.trim()}>+ {text.addClass}</Button>
      </form>
    </section>
  );
}
