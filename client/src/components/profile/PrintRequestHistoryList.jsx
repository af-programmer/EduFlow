import Badge from '../common/Badge';
import { printRequestsApi } from '../../api/printRequestsApi';
import toast from 'react-hot-toast';
import { openBlob } from '../../utils/openFile';
import t from '../../locales/he';
import { formatDate } from '../../utils/formatDate';

export default function PrintRequestHistoryList({ requests }) {
  async function handleCover(id) {
    try {
      const res = await printRequestsApi.getCover(id);
      openBlob(new Blob([res.data], { type: 'application/pdf' }), `cover-${id}.pdf`);
    } catch {
      toast.error(t.print.coverFailed);
    }
  }

  return (
    <div className="card overflow-hidden">
      <div className="px-5 py-4 border-b border-gray-100 font-semibold text-gray-900">
        {t.print.history(requests.length)}
      </div>
      {requests.length === 0 ? (
        <p className="text-center py-10 text-gray-400 text-sm">{t.print.none}</p>
      ) : (
        <div className="divide-y divide-gray-50">
          {requests.map((req) => (
            <div key={req.id} className="flex items-center justify-between px-5 py-3">
              <div>
                <p className="text-sm font-medium text-gray-900">{req.subject_name}</p>
                <p className="text-xs text-gray-500">
                  {req.lesson_date ? formatDate(req.lesson_date) : ''} · {req.total_copies} {t.print.copies}
                </p>
                {req.notes && (
                  <p className="text-xs text-gray-400 mt-0.5 italic line-clamp-1">{req.notes}</p>
                )}
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                <Badge label={t.priority[req.priority]} variant={req.priority} />
                <Badge label={t.status[req.status]} variant={req.status} />
                <button type="button" onClick={() => handleCover(req.id)}
                  className="text-xs text-primary-600 hover:text-primary-700 font-medium">
                  {t.print.cover}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
