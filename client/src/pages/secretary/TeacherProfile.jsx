import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { teachersApi } from '../../api/usersApi';
import { printRequestsApi } from '../../api/printRequestsApi';
import { messagesApi } from '../../api/messagesApi';
import Spinner from '../../components/common/Spinner';
import Modal from '../../components/common/Modal';
import Button from '../../components/common/Button';
import TeacherProfileCard from '../../components/profile/TeacherProfileCard';
import PrintRequestHistoryList from '../../components/profile/PrintRequestHistoryList';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import t from '../../locales/he';

export default function TeacherProfile() {
  const { id } = useParams();
  const [profile, setProfile] = useState(null);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showMessageModal, setShowMessageModal] = useState(false);
  const [sending, setSending] = useState(false);
  const { register, handleSubmit, reset } = useForm();

  useEffect(() => {
    Promise.all([
      teachersApi.getProfile(id),
      printRequestsApi.getAll({ teacherId: id, limit: 20 }),
    ]).then(([profileRes, reqRes]) => {
      setProfile(profileRes.data.data);
      setRequests(reqRes.data.data || []);
    }).catch(() => {}).finally(() => setLoading(false));
  }, [id]);

  const sendMessage = async (data) => {
    setSending(true);
    try {
      await messagesApi.send({ recipient_id: parseInt(id), subject: data.subject, body: data.body });
      toast.success(t.messages.sent);
      setShowMessageModal(false);
      reset();
    } catch { toast.error(t.messages.sendFailed); }
    finally { setSending(false); }
  };

  if (loading) return <Spinner className="py-20" />;
  if (!profile) return (
    <div className="text-center py-20 text-gray-400">
      <p>{t.users.teacherNotFound}</p>
      <Link to="/secretary/teachers" className="text-primary-600 mt-2 block">→ {t.users.backToTeachers}</Link>
    </div>
  );

  return (
    <div className="space-y-5 max-w-4xl">
      <div className="flex items-center justify-between">
        <Link to="/secretary/teachers" className="text-sm text-gray-500 hover:text-gray-700 flex items-center gap-1">→ {t.common.back}</Link>
        <Button onClick={() => setShowMessageModal(true)}>✉️ {t.messages.sendMessage}</Button>
      </div>
      <TeacherProfileCard profile={profile} />
      <PrintRequestHistoryList requests={requests} />
      <Modal isOpen={showMessageModal} onClose={() => setShowMessageModal(false)} title={t.messages.sendToTeacher}>
        <form onSubmit={handleSubmit(sendMessage)} className="space-y-4">
          <div>
            <label className="label">{t.messages.subject}</label>
            <input {...register('subject')} type="text" className="input" placeholder={t.messages.subjectPlaceholder} />
          </div>
          <div>
            <label className="label">{t.messages.message} *</label>
            <textarea {...register('body', { required: true })} rows={5} className="input resize-none" placeholder={t.messages.bodyPlaceholder} />
          </div>
          <div className="flex gap-3 justify-end">
            <Button variant="secondary" type="button" onClick={() => setShowMessageModal(false)}>{t.common.cancel}</Button>
            <Button type="submit" loading={sending}>{t.messages.sendMessage}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
