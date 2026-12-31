import t from '../../locales/he';

export default function StudentTable({ students, readOnly, onEditStudent, onViewGrades, search }) {
  const cols = ['#', t.users.name, t.students.idNumber, t.students.number, t.students.fatherPhone, t.students.motherPhone, t.students.homePhone, t.users.email, ...(readOnly ? [] : [''])];
  return (
    <div className="card overflow-hidden">
      <table className="w-full text-sm">
        <thead className="bg-gray-50">
          <tr>
            {cols.map((h) => <th key={h} className="text-start px-4 py-3 text-gray-500 font-medium">{h}</th>)}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-50">
          {students.map((s, i) => (
            <tr key={s.id} className="hover:bg-gray-50">
              <td className="px-4 py-3 text-gray-400">{i + 1}</td>
              <td className="px-4 py-3 font-medium text-gray-900">
                <button onClick={() => onViewGrades(s)} className="text-primary-700 hover:underline text-start">{s.name}</button>
              </td>
              <td className="px-4 py-3 text-gray-600">{s.id_number || '—'}</td>
              <td className="px-4 py-3 text-gray-600">{s.student_number || '—'}</td>
              <td className="px-4 py-3 text-gray-600 whitespace-nowrap">{s.phone_father || '—'}</td>
              <td className="px-4 py-3 text-gray-600 whitespace-nowrap">{s.phone_mother || '—'}</td>
              <td className="px-4 py-3 text-gray-600 whitespace-nowrap">{s.phone_home || '—'}</td>
              <td className="px-4 py-3 text-gray-600">{s.parent_email || '—'}</td>
              {!readOnly && (
                <td className="px-4 py-3">
                  <button onClick={() => onEditStudent(s)} className="text-primary-600 hover:text-primary-800 text-xs">{t.common.edit}</button>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
      {students.length === 0 && (
        <p className="text-center py-8 text-gray-400 text-sm">
          {search ? t.students.noMatch : t.students.none}
        </p>
      )}
    </div>
  );
}
