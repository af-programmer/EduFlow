import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { usersApi } from '../../api/usersApi';
import { messagesApi } from '../../api/messagesApi';
import Spinner from '../../components/common/Spinner';
import Modal from '../../components/common/Modal';
import Button from '../../components/common/Button';
import StaffProfileCard from '../../components/profile/StaffProfileCard';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import t from '../../locales/he';

export default function StaffProfile() {
  const { id } = useParams();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showMessageModal, setShowMessageModal] = useState(false);
  const [sending, setSending] = useState(false);
  const { register, handleSubmit, reset } = useForm();

  useEffect(() => {
    usersApi.getProfile(id).then((r) => setProfile(r.data.data)).catch(() => {}).finally(() => setLoading(false));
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
      <p>{t.users.staffNotFound}</p>
      <Link to="/admin/staff" className="text-primary-600 mt-2 block">→ {t.users.backToStaff}</Link>
    </div>
  );

  return (
    <div className="space-y-5 max-w-3xl">
      <div className="flex items-center justify-between">
        <Link to="/admin/staff" className="text-sm text-gray-500 hover:text-gray-700">→ {t.common.back}</Link>
        <Button onClick={() => setShowMessageModal(true)}>✉️ {t.messages.sendMessage}</Button>
      </div>
      <StaffProfileCard profile={profile} />
      <Modal isOpen={showMessageModal} onClose={() => setShowMessageModal(false)} title={t.messages.sendTo(profile.name)}>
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
