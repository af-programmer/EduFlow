import { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { classesStudentsApi } from '../../api/usersApi';
import { schoolYearsApi } from '../../api/schoolYearsApi';
import useAuthStore from '../../store/authStore';
import StudentGradesModal from './StudentGradesModal';
import Spinner from './Spinner';
import t from '../../locales/he';

const text = t.graduates;
const LEFT = 'left';

const groupKey = (s) => (s.graduation_year ? String(s.graduation_year) : LEFT);

function groupTitle(key, students) {
  if (key === LEFT) return text.left;
  const cohort = students[0].cohort_name;
  return cohort ? text.cohort(cohort, key) : text.yearOnly(key);
}

function CohortNameForm({ year, name, onSaved }) {
  const [value, setValue] = useState(null);

  if (value === null) {
    return (
      <button onClick={() => setValue(name || '')} className="text-xs text-primary-600 hover:text-primary-800 font-medium">
        {name ? t.common.edit : text.setCohort}
      </button>
    );
  }
  const save = async (e) => {
    e.preventDefault();
    try {
      await schoolYearsApi.nameCohort(year, value.trim());
      setValue(null);
      onSaved();
    } catch (err) {
      toast.error(err.message);
    }
  };
  return (
    <form onSubmit={save} className="flex items-center gap-2">
      <input autoFocus value={value} onChange={(e) => setValue(e.target.value)} maxLength={20}
        aria-label={text.cohortNumber} placeholder={text.cohortNumber} className="input w-28 py-1 text-sm" />
      <button type="submit" disabled={!value.trim()} className="text-xs font-medium text-primary-700 disabled:opacity-50">{t.common.save}</button>
      <button type="button" onClick={() => setValue(null)} className="text-xs text-gray-500">{t.common.cancel}</button>
    </form>
  );
}

export default function GraduatesView() {
  const isAdmin = useAuthStore((s) => s.user?.role) === 'admin';
  const [students, setStudents] = useState(null);
  const [failed, setFailed] = useState(false);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState('all');
  const [gradesStudent, setGradesStudent] = useState(null);

  const load = useCallback(() => classesStudentsApi.getGraduates()
    .then((res) => setStudents(res.data.data))
    .catch(() => setFailed(true)), []);
  useEffect(() => { load(); }, [load]);

  // Newest cohort first, students who left at the end.
  const groups = useMemo(() => {
    const byKey = {};
    (students || []).forEach((s) => { (byKey[groupKey(s)] ??= []).push(s); });
    return Object.entries(byKey)
      .sort(([a], [b]) => (a === LEFT) - (b === LEFT) || b - a)
      .map(([key, list]) => ({ key, list, title: groupTitle(key, list) }));
  }, [students]);

  if (failed) return <p className="card p-12 text-center text-gray-500">{text.loadFailed}</p>;
  if (!students) return <Spinner className="py-20" />;
  if (!students.length)
    return (
      <div className="card p-12 text-center text-gray-400">
        <div className="text-5xl mb-3">🎓</div>
        <p>{text.none}</p>
      </div>
    );

  const q = search.trim().toLowerCase();
  const matches = (s) => !q || [s.name, s.student_number, s.id_number].some((v) => v?.toLowerCase().includes(q));
  const visible = groups
    .filter((g) => selected === 'all' || g.key === selected)
    .map((g) => ({ ...g, list: g.list.filter(matches) }))
    .filter((g) => g.list.length);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-3">
        <input type="text" placeholder={t.students.searchPlaceholder} value={search}
          onChange={(e) => setSearch(e.target.value)} className="input flex-1 min-w-48 text-sm" />
        <select value={selected} onChange={(e) => setSelected(e.target.value)} aria-label={text.cohortNumber} className="input w-56 text-sm">
          <option value="all">{text.all}</option>
          {groups.map((g) => <option key={g.key} value={g.key}>{g.title}</option>)}
        </select>
      </div>

      {!visible.length && <p className="card p-8 text-center text-gray-400">{t.students.noMatch}</p>}

      {visible.map(({ key, list, title }) => (
        <div key={key} className="card overflow-hidden">
          <div className="flex items-center gap-3 px-4 py-2.5 bg-primary-50 border-b border-primary-100">
            <span className="font-semibold text-primary-800">{key === LEFT ? '' : '🎓 '}{title}</span>
            {isAdmin && key !== LEFT && <CohortNameForm year={key} name={list[0].cohort_name} onSaved={load} />}
            <span className="ms-auto text-sm text-primary-600">{text.count(list.length)}</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50">
                <tr>
                  {(key === LEFT ? text.leftColumns : text.columns).map((h) => (
                    <th key={h} className="text-start px-3 py-2 text-gray-500 font-medium">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {list.map((s) => (
                  <tr key={s.id} className="hover:bg-gray-50">
                    <td className="px-3 py-2 font-medium text-gray-900">{s.name}</td>
                    <td className="px-3 py-2 text-gray-500">{s.class_name}</td>
                    <td className="px-3 py-2 text-gray-500">{s.student_number || '—'}</td>
                    <td className="px-3 py-2 text-gray-500">{s.id_number || '—'}</td>
                    {key === LEFT && <td className="px-3 py-2 text-gray-500">{[s.left_in, s.note].filter(Boolean).join(' · ')}</td>}
                    <td className="px-3 py-2">
                      <button onClick={() => setGradesStudent(s)} className="text-xs text-primary-600 hover:text-primary-800 font-medium">
                        {text.viewGrades}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ))}

      {gradesStudent && <StudentGradesModal student={gradesStudent} onClose={() => setGradesStudent(null)} />}
    </div>
  );
}
