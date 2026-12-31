import { useState, useEffect } from 'react';
import { classesStudentsApi } from '../../api/usersApi';
import { rolloverApi } from '../../api/rolloverApi';
import Spinner from './Spinner';
import t from '../../locales/he';

export default function StudentGradesModal({ student, onClose }) {
  const [grades, setGrades] = useState([]);
  const [archived, setArchived] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('current');

  useEffect(() => {
    Promise.all([
      classesStudentsApi.getStudentGrades(student.id),
      rolloverApi.getArchivedGrades(student.id),
    ])
      .then(([cur, arc]) => {
        setGrades(cur.data.data || []);
        setArchived(arc.data.data || []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [student.id]);

  const groupBySubject = (list) =>
    list.reduce((acc, g) => {
      const key = g.subject_name || g.subject_name;
      if (!acc[key]) acc[key] = [];
      acc[key].push(g);
      return acc;
    }, {});

  const avg = (list) =>
    (list.reduce((s, g) => s + parseFloat(g.grade), 0) / list.length).toFixed(1);

  const GradesTable = ({ list, showYear = false }) => {
    const bySubject = groupBySubject(list);
    if (list.length === 0)
      return <p className="text-center py-12 text-gray-400">אין ציונים.</p>;
    return Object.entries(bySubject).map(([subject, rows]) => (
      <div key={subject} className="card overflow-hidden">
        <div className="flex items-center justify-between px-4 py-2 bg-primary-50">
          <span className="font-semibold text-primary-800">{subject}</span>
          <span className="text-sm text-primary-600">ממוצע: {avg(rows)}</span>
        </div>
        <table className="w-full text-sm">
          <thead className="bg-gray-50">
            <tr>
              {[showYear && 'שנה', 'תאריך', 'סוג', 'ציון', 'מקסימום', 'מורה', 'הערות']
                .filter(Boolean)
                .map(h => <th key={h} className="text-start px-3 py-2 text-gray-500 font-medium">{h}</th>)}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {rows.map((g, i) => (
              <tr key={g.id ?? i} className="hover:bg-gray-50">
                {showYear && <td className="px-3 py-2 text-gray-400">{g.academic_year}</td>}
                <td className="px-3 py-2 text-gray-600">{g.date?.slice(0, 10)}</td>
                <td className="px-3 py-2 text-gray-600 capitalize">{t.examTypes[g.exam_type] || g.exam_type}</td>
                <td className="px-3 py-2 font-semibold text-gray-900">{g.grade}</td>
                <td className="px-3 py-2 text-gray-400">{g.max_grade}</td>
                <td className="px-3 py-2 text-gray-600">{g.teacher_name}</td>
                <td className="px-3 py-2 text-gray-400">{g.notes || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    ));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[85vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <div>
            <h2 className="text-lg font-bold text-gray-900">{student.name}</h2>
            <p className="text-xs text-gray-400">
              {student.id_number ? `ת.ז: ${student.id_number} · ` : ''}
              מספר תלמיד #{student.student_number}
            </p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl leading-none">&times;</button>
        </div>

        <div className="flex border-b border-gray-100">
          {[['current', 'ציונים נוכחיים'], ['archived', 'ציונים קודמים']].map(([key, label]) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`px-5 py-2.5 text-sm font-medium transition-colors ${
                tab === key
                  ? 'border-b-2 border-primary-500 text-primary-700'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              {label}
              {key === 'archived' && archived.length > 0 && (
                <span className="ms-1.5 text-xs bg-gray-100 text-gray-500 rounded-full px-1.5 py-0.5">
                  {archived.length}
                </span>
              )}
            </button>
          ))}
        </div>

        <div className="overflow-auto flex-1 p-4 space-y-4">
          {loading ? (
            <Spinner className="py-12" />
          ) : tab === 'current' ? (
            <GradesTable list={grades} />
          ) : (
            <GradesTable list={archived} showYear />
          )}
        </div>
      </div>
    </div>
  );
}
