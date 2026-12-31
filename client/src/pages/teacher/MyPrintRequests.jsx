import { Link } from 'react-router-dom';
import { useMyPrintRequests } from '../../hooks/usePrintRequests';
import PrintCard from '../../components/print/PrintCard';
import Pagination from '../../components/common/Pagination';
import Button from '../../components/common/Button';
import Spinner from '../../components/common/Spinner';
import { useState } from 'react';
import t from '../../locales/he';

const STATUS_ORDER = { pending: 0, in_progress: 1, printed: 2, completed: 3 };

export default function MyPrintRequests() {
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const { data, pagination, loading } = useMyPrintRequests({ page });

  if (loading) return <Spinner className="py-20" />;

  const filtered = statusFilter ? data.filter((r) => r.status === statusFilter) : data;
  const sorted = [...filtered].sort((a, b) => (STATUS_ORDER[a.status] ?? 9) - (STATUS_ORDER[b.status] ?? 9));

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-3">
          <p className="text-gray-500 text-sm">{t.print.total(pagination?.total || 0)}</p>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="input text-sm py-1 px-2 h-auto"
          >
            <option value="">{t.print.allStatuses}</option>
            <option value="pending">{t.status.pending}</option>
            <option value="in_progress">{t.status.in_progress}</option>
            <option value="printed">{t.status.printed}</option>
            <option value="completed">{t.status.completed}</option>
          </select>
        </div>
        <Link to="/teacher/new-print-request">
          <Button>+ {t.nav.newRequest}</Button>
        </Link>
      </div>

      {data.length === 0 ? (
        <div className="text-center py-20 card">
          <div className="text-6xl mb-4">🖨️</div>
          <p className="text-lg font-semibold text-gray-700">{t.print.none}</p>
          <p className="text-gray-400 text-sm mt-2">{t.print.createFirstHint}</p>
          <Link to="/teacher/new-print-request" className="mt-4 inline-block">
            <Button>{t.print.create}</Button>
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {sorted.map((req) => (
            <PrintCard key={req.id} request={req} />
          ))}
        </div>
      )}

      <Pagination pagination={pagination} onPageChange={setPage} />
    </div>
  );
}
