import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { teachersApi } from '../../api/usersApi';
import Spinner from '../../components/common/Spinner';
import Badge from '../../components/common/Badge';
import Pagination from '../../components/common/Pagination';
import t from '../../locales/he';

export default function TeachersList() {
  const [teachers, setTeachers] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    setLoading(true);
    teachersApi.getAll({ search, page, limit: 20 })
      .then((r) => {
        setTeachers(r.data.data || []);
        setPagination(r.data.pagination);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [search, page]);

  return (
    <div className="space-y-5">
      {/* Search */}
      <div className="card p-4">
        <input
          type="search"
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          className="input max-w-md"
          placeholder={t.users.searchTeachers}
        />
      </div>

      {/* Teacher Grid */}
      {loading ? (
        <Spinner className="py-16" />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {teachers.map((teacher) => (
              <Link
                key={teacher.id}
                to={`/secretary/teachers/${teacher.id}`}
                className="card p-5 hover:shadow-md transition-shadow group"
              >
                <div className="flex items-start gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-100 text-primary-700 font-bold text-xl flex-shrink-0">
                    {teacher.name?.[0]?.toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-gray-900 group-hover:text-primary-600 transition-colors">
                      {teacher.name}
                    </p>
                    <p className="text-sm text-gray-500 truncate">{teacher.email}</p>
                    <div className="mt-2 flex flex-wrap gap-1">
                      {teacher.role === 'Educator'
                        ? <Badge label={t.roles.Educator} variant="Educator" />
                        : <Badge label={t.roles.teacher} variant="professional_teacher" />}
                      {!!teacher.is_suspended && <Badge label={t.users.suspended} variant="urgent" />}
                      {!teacher.is_active && <Badge label={t.users.inactive} variant="pending" />}
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>

          {teachers.length === 0 && (
            <div className="text-center py-16 card text-gray-400">
              <div className="text-5xl mb-3">👩‍🏫</div>
              <p>{t.users.noTeachers}</p>
            </div>
          )}

          <Pagination pagination={pagination} onPageChange={setPage} />
        </>
      )}
    </div>
  );
}
