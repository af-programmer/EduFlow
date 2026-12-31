import { useState, useEffect, useMemo } from 'react';
import { classesStudentsApi } from '../../api/usersApi';
import StudentGradesModal from './StudentGradesModal';
import Spinner from './Spinner';

export default function GraduatesView() {
  const [graduates, setGraduates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedYear, setSelectedYear] = useState('all');
  const [gradesStudent, setGradesStudent] = useState(null);

  useEffect(() => {
    classesStudentsApi.getGraduates()
      .then(res => setGraduates(res.data.data || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const years = useMemo(() =>
    [...new Set(graduates.map(g => g.graduation_year))].sort((a, b) => b - a),
    [graduates]
  );

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return graduates.filter(g =>
      (selectedYear === 'all' || g.graduation_year === Number(selectedYear)) &&
      (!q || g.name.toLowerCase().includes(q) || g.student_number?.includes(q) || g.id_number?.includes(q))
    );
  }, [graduates, search, selectedYear]);

  const byYear = useMemo(() =>
    filtered.reduce((acc, g) => {
      const y = g.graduation_year;
      if (!acc[y]) acc[y] = [];
      acc[y].push(g);
      return acc;
    }, {}),
    [filtered]
  );

  if (loading) return <Spinner className="py-20" />;

  if (!graduates.length)
    return (
      <div className="card p-12 text-center text-gray-400">
        <div className="text-5xl mb-3">🎓</div>
        <p>אין בוגרים עדיין.</p>
      </div>
    );

  return (
    <div className="space-y-5">
      <div className="flex gap-3">
        <input
          type="text"
          placeholder="חיפוש לפי שם, ת.ז או מספר תלמיד..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="input flex-1 text-sm"
        />
        <select
          value={selectedYear}
          onChange={e => setSelectedYear(e.target.value)}
          className="input w-36 text-sm"
        >
          <option value="all">כל השנים</option>
          {years.map(y => <option key={y} value={y}>{y}</option>)}
        </select>
      </div>

      {Object.entries(byYear)
        .sort(([a], [b]) => b - a)
        .map(([year, students]) => (
          <div key={year} className="card overflow-hidden">
            <div className="flex items-center justify-between px-4 py-2.5 bg-primary-50 border-b border-primary-100">
              <span className="font-semibold text-primary-800">🎓 בוגרי {year}</span>
              <span className="text-sm text-primary-600">{students.length} תלמידים</span>
            </div>
            <table className="w-full text-sm">
              <thead className="bg-gray-50">
                <tr>
                  {['שם', 'כיתה אחרונה', 'מספר תלמיד', 'ת.ז', 'ציונים'].map(h => (
                    <th key={h} className="text-start px-3 py-2 text-gray-500 font-medium">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {students.map(s => (
                  <tr key={s.id} className="hover:bg-gray-50">
                    <td className="px-3 py-2 font-medium text-gray-900">{s.name}</td>
                    <td className="px-3 py-2 text-gray-500">{s.class_name}</td>
                    <td className="px-3 py-2 text-gray-500">{s.student_number || '—'}</td>
                    <td className="px-3 py-2 text-gray-500">{s.id_number || '—'}</td>
                    <td className="px-3 py-2">
                      <button
                        onClick={() => setGradesStudent(s)}
                        className="text-xs text-primary-600 hover:text-primary-800 font-medium"
                      >
                        צפה בציונים
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}

      {gradesStudent && (
        <StudentGradesModal student={gradesStudent} onClose={() => setGradesStudent(null)} />
      )}
    </div>
  );
}
