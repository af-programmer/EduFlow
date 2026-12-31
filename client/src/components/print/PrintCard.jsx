import { useState } from 'react';
import Badge from '../common/Badge';
import PdfViewer from '../common/PdfViewer';
import { printRequestsApi } from '../../api/printRequestsApi';
import { openFile } from '../../utils/openFile';
import toast from 'react-hot-toast';
import t from '../../locales/he';
import { formatDate, formatDateTime } from '../../utils/formatDate';

export default function PrintCard({ request, onStatusChange, onDelete, showTeacher = false, showCover = false }) {
  const isUrgent = request.priority === 'urgent';
  const [openingFile, setOpeningFile] = useState(false);
  const [coverData, setCoverData] = useState(null);
  const [openingCover, setOpeningCover] = useState(false);

  async function handleOpenFile() {
    setOpeningFile(true);
    try {
      const res = await printRequestsApi.getById(request.id);
      const files = res.data?.data?.files || [];
      if (!files.length) { toast.error(t.print.noFiles); return; }
      await Promise.all(files.map((f) => openFile(f.stored_name, f.original_name)));
    } catch {
      toast.error(t.common.openFileFailed);
    } finally {
      setOpeningFile(false);
    }
  }

  async function handleCover() {
    setOpeningCover(true);
    try {
      const res = await printRequestsApi.getCover(request.id);
      setCoverData(res.data);
    } catch {
      toast.error(t.print.coverFailed);
    } finally {
      setOpeningCover(false);
    }
  }

  return (
    <>
      <div className={`card p-4 ${isUrgent ? 'ring-2 ring-red-400 bg-red-50' : ''}`}>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <Badge label={t.priority[request.priority]} variant={request.priority} pulse={isUrgent} />
              <Badge label={t.status[request.status]} variant={request.status} />
            </div>
            {showTeacher && <p className="mt-1.5 font-semibold text-gray-900">{request.teacher_name}</p>}
            <p className="mt-1 text-sm text-gray-600">{request.subject_name}</p>
          </div>
          <div className="text-end flex-shrink-0">
            <p className="text-2xl font-bold text-gray-900">{request.total_copies}</p>
            <p className="text-xs text-gray-500">{t.print.copies}</p>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-gray-500">
          <div><span className="font-medium">{t.print.dateLabel}</span>{' '}
            {request.lesson_date ? formatDate(request.lesson_date) : '—'}
          </div>
          <div><span className="font-medium">{t.print.timeLabel}</span> {request.lesson_time?.slice(0, 5) || '—'}</div>
          <div><span className="font-medium">{t.print.submittedLabel}</span>{' '}
            {formatDateTime(request.created_at)}
          </div>
        </div>

        {request.notes && (
          <p className="mt-2 text-xs text-gray-500 bg-gray-50 rounded-lg px-3 py-2 line-clamp-2">{request.notes}</p>
        )}

        <div className="mt-3 pt-3 border-t border-gray-100 flex flex-col gap-2">
          <div className="flex gap-2">
            <button onClick={handleOpenFile} disabled={openingFile}
              className="flex-1 btn-ghost text-xs py-1.5">
              🖨️ {openingFile ? t.print.opening : t.print.openFile}
            </button>
            {showCover && (
              <button onClick={handleCover} disabled={openingCover} className="flex-1 btn-ghost text-xs py-1.5">
                📄 {openingCover ? t.print.generating : t.print.cover}
              </button>
            )}
          </div>

          {onStatusChange && (
            <select value={request.status} onChange={(e) => onStatusChange(request.id, e.target.value)}
              className="input text-sm py-1.5">
              <option value="pending">{t.status.pending}</option>
              <option value="in_progress">{t.status.in_progress}</option>
              <option value="printed">{t.status.printed}</option>
              <option value="completed">{t.status.completed}</option>
            </select>
          )}

          {onDelete && (
            <button onClick={() => onDelete(request.id)}
              className="text-xs text-red-500 hover:text-red-700 text-center py-1">
              🗑️ {t.common.delete}
            </button>
          )}
        </div>
      </div>

      {coverData && (
        <PdfViewer
          blobData={coverData}
          title={t.print.coverFor(request.subject_name || t.print.requestTitle)}
          onClose={() => setCoverData(null)}
        />
      )}
    </>
  );
}
