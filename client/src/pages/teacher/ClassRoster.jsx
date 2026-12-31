import { useEffect, useState } from 'react';
import { useParams, Link, Navigate } from 'react-router-dom';
import apiFetch from '../../api/apiFetch';
import Spinner from '../../components/common/Spinner';
import toast from 'react-hot-toast';
import t from '../../locales/he';
import { formatDate } from '../../utils/formatDate';

export default function ClassRoster() {
  const { classId } = useParams();
  const [students, setStudents] = useState(null);
  const [className, setClassName] = useState('');
  const [allowed, setAllowed] = useState(true);

  useEffect(() => {
    Promise.all([
      apiFetch.get(`/classes/${classId}/students`),
      apiFetch.get(`/classes/${classId}`),
    ])
      .then(([studentsRes, classRes]) => {
        setStudents(studentsRes.data.data || []);
        setClassName(classRes.data.data?.name || t.classes.named(classId));
      })
      .catch((err) => {
        if (err.status === 403) {
          setAllowed(false);
        } else {
          toast.error(t.classes.rosterFailed);
          setStudents([]);
        }
      });
  }, [classId]);

  if (!allowed) return <Navigate to="/teacher/grades" replace />;
  if (students === null) return <Spinner className="py-20" />;

  return (
    <div className="space-y-5 max-w-3xl">
      <div className="flex items-center gap-4">
        <Link to="/teacher/grades" className="text-sm text-gray-500 hover:text-gray-700">→ {t.common.back}</Link>
        <h2 className="text-xl font-bold text-gray-900">{className} — {t.classes.roster}</h2>
        <span className="ms-auto text-sm text-gray-400">{students.length} {t.students.students}</span>
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="text-start px-4 py-3 text-gray-500 font-medium w-10">#</th>
              <th className="text-start px-4 py-3 text-gray-500 font-medium">{t.students.name}</th>
              <th className="text-start px-4 py-3 text-gray-500 font-medium">{t.students.idNumber}</th>
              <th className="text-start px-4 py-3 text-gray-500 font-medium">{t.students.number}</th>
              <th className="text-start px-4 py-3 text-gray-500 font-medium">{t.students.fatherPhone}</th>
              <th className="text-start px-4 py-3 text-gray-500 font-medium">{t.students.motherPhone}</th>
              <th className="text-start px-4 py-3 text-gray-500 font-medium">{t.students.homePhone}</th>
              <th className="text-start px-4 py-3 text-gray-500 font-medium">{t.students.parentEmail}</th>
              <th className="text-start px-4 py-3 text-gray-500 font-medium">{t.students.birthDate}</th>
              <th className="text-start px-4 py-3 text-gray-500 font-medium w-32">{t.common.notes}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {students.map((s, i) => (
              <tr key={s.id} className="hover:bg-gray-50">
                <td className="px-4 py-3 text-gray-400">{i + 1}</td>
                <td className="px-4 py-3 font-medium text-gray-900">{s.name}</td>
                <td className="px-4 py-3 text-gray-600">{s.id_number || '—'}</td>
                <td className="px-4 py-3 text-gray-600">{s.student_number || '—'}</td>
                <td className="px-4 py-3 text-gray-600">{s.phone_father || '—'}</td>
                <td className="px-4 py-3 text-gray-600">{s.phone_mother || '—'}</td>
                <td className="px-4 py-3 text-gray-600">{s.phone_home || '—'}</td>
                <td className="px-4 py-3 text-gray-600">{s.parent_email || '—'}</td>
                <td className="px-4 py-3 text-gray-600">{s.date_of_birth ? formatDate(s.date_of_birth) : '—'}</td>
                <td className="px-4 py-3">
                  <div className="h-7 w-24 border border-gray-200 rounded" />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {students.length === 0 && (
          <p className="text-center py-10 text-gray-400 text-sm">{t.students.noneInClass}</p>
        )}
      </div>

      <div className="flex justify-end">
        <button
          onClick={() => window.print()}
          className="btn-ghost text-sm px-4 py-2"
        >
          🖨️ {t.classes.printRoster}
        </button>
      </div>
    </div>
  );
}
