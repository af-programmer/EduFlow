import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { notificationsApi } from '../../api/notificationsApi';
import Button from '../common/Button';
import toast from 'react-hot-toast';
import t from '../../locales/he';

export default function AnnouncementForm({ onSent }) {
  const [sending, setSending] = useState(false);
  const { register, handleSubmit, reset } = useForm();

  const onSubmit = async (data) => {
    setSending(true);
    try {
      await notificationsApi.createAnnouncement({ title: data.title, content: data.message, targetRole: data.target });
      toast.success(t.announcements.sent);
      reset();
      onSent?.({ title: data.title, target: data.target });
    } catch { toast.error(t.announcements.sendFailed); }
    finally { setSending(false); }
  };

  return (
    <div className="card p-5">
      <h2 className="text-lg font-semibold mb-4 text-gray-900">🔔 {t.announcements.title}</h2>
      <p className="text-sm text-gray-600 mb-4">{t.announcements.hint}</p>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label className="label">{t.messages.to} *</label>
          <select {...register('target', { required: true })} className="input">
            <option value="all">{t.users.allStaff}</option>
            <option value="all_teachers">{t.users.allTeachers}</option>
            <option value="professional_teacher">{t.recipients.professional_teacher}</option>
            <option value="Educator">{t.recipients.Educator}</option>
            <option value="all_secretaries">{t.recipients.all_secretaries}</option>
            <option value="admin">{t.recipients.admin}</option>
          </select>
        </div>
        <div>
          <label className="label">{t.announcements.heading} *</label>
          <input {...register('title', { required: true })} type="text" className="input" placeholder={t.announcements.headingPlaceholder} />
        </div>
        <div>
          <label className="label">{t.messages.message} *</label>
          <textarea {...register('message', { required: true })} rows={6} className="input resize-none" placeholder={t.announcements.bodyPlaceholder} />
        </div>
        <div className="flex gap-3">
          <Button type="submit" loading={sending} className="flex-1">📢 {t.announcements.send}</Button>
        </div>
      </form>
    </div>
  );
}
