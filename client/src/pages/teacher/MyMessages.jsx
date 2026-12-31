import { useState, useEffect } from 'react';
import { teachersApi } from '../../api/usersApi';
import Button from '../../components/common/Button';
import MessageInbox from '../../components/common/MessageInbox';
import ComposeMessageModal from '../../components/common/ComposeMessageModal';
import useAuthStore from '../../store/authStore';
import t from '../../locales/he';

export default function MyMessages() {
  const { user } = useAuthStore();
  const [showModal, setShowModal] = useState(false);
  const [recipients, setRecipients] = useState([]);
  const [inboxKey, setInboxKey] = useState(0);

  const isHomeroom = user?.role === 'Educator';

  useEffect(() => {
    const requests = [
      teachersApi.getSecretaries().then((r) => (r.data.data || []).map((u) => ({ ...u, _group: t.roles.secretary }))),
    ];
    if (isHomeroom) {
      requests.push(
        teachersApi.getMyHomeroomTeachers().then((r) => (r.data.data || []).map((u) => ({ ...u, _group: t.messages.myClassTeacher })))
      );
    }
    Promise.all(requests)
      .then((groups) => setRecipients(groups.flat()))
      .catch(() => {});
  }, [isHomeroom]);

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button onClick={() => setShowModal(true)}>✉️ {t.messages.new}</Button>
      </div>

      <MessageInbox refreshKey={inboxKey} />

      <ComposeMessageModal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        recipients={recipients}
        getOptionLabel={(r) => `${r.name}${r._group ? ` — ${r._group}` : ''}`}
        onSent={() => setInboxKey((k) => k + 1)}
      />
    </div>
  );
}
