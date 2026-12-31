import toast from 'react-hot-toast';
import { openFile } from '../../utils/openFile';
import t from '../../locales/he';
import { formatDateTime } from '../../utils/formatDate';

export default function MessageDetailPanel({ message, onDeleteMessage, onClose }) {
  async function handleOpenAttachment() {
    try {
      await openFile(message.attachment_path, message.attachment_name);
    } catch {
      toast.error(t.common.openFileFailed);
    }
  }

  if (!message) {
    return (
      <div className="card p-5 h-full flex items-center justify-center text-gray-400 text-center">
        <div>
          <div className="text-5xl mb-3">✉️</div>
          <p>{t.messages.selectToRead}</p>
        </div>
      </div>
    );
  }
  return (
    <div className="card p-5">
      <div className="flex justify-between items-start gap-3 mb-1">
        <h3 className="font-semibold text-lg text-gray-900">{message.subject || t.messages.noSubject}</h3>
        <div className="flex items-center gap-2 flex-shrink-0">
          <button
            onClick={() => onDeleteMessage(message)}
            className="text-gray-400 hover:text-red-500 transition-colors text-sm"
            title={t.messages.deleteMessage}
          >🗑 {t.common.delete}</button>
          {onClose && (
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-700 transition-colors text-lg leading-none"
              title={t.common.close}
            >✕</button>
          )}
        </div>
      </div>
      <p className="text-sm text-gray-500 mt-1 mb-4">
        {t.messages.from} <b>{message.sender_name}</b> · {formatDateTime(message.created_at)}
      </p>
      <p className="text-gray-700 leading-relaxed whitespace-pre-wrap">{message.body}</p>
      {message.attachment_path && (
        <button type="button" onClick={handleOpenAttachment}
          className="mt-4 inline-flex items-center gap-2 text-sm text-primary-600 hover:underline">
          📎 {message.attachment_name}
        </button>
      )}
    </div>
  );
}
