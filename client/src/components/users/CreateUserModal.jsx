import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { usersApi } from '../../api/usersApi';
import Modal from '../common/Modal';
import Button from '../common/Button';
import toast from 'react-hot-toast';
import t from '../../locales/he';

export default function CreateUserModal({ isOpen, onClose, classes, onCreated }) {
  const [submitting, setSubmitting] = useState(false);
  const { register, handleSubmit, reset, watch, formState: { errors } } = useForm();
  const selectedRole = watch('role', '');

  const handleClose = () => { onClose(); reset(); };

  const createUser = async (data) => {
    setSubmitting(true);
    try {
      const payload = {
        name: data.name,
        email: data.email,
        password: data.password,
        role: data.role,
        phone: data.phone || undefined,
        homeroom_class_ids: data.role === 'Educator'
          ? (Array.isArray(data.homeroom_class_ids)
              ? data.homeroom_class_ids.map(Number)
              : data.homeroom_class_ids ? [Number(data.homeroom_class_ids)] : [])
          : [],
      };
      await usersApi.create(payload);
      toast.success(t.users.created);
      handleClose();
      onCreated();
    } catch (err) {
      toast.error(err.message || t.users.createFailed);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title={t.users.createTitle}>
      <form onSubmit={handleSubmit(createUser)} className="space-y-4">
        <div>
          <label className="label">{t.users.fullName} *</label>
          <input {...register('name', { required: true })} className="input" placeholder={t.users.fullNameExample} />
          {errors.name && <p className="text-red-500 text-xs mt-1">{t.users.nameRequired}</p>}
        </div>
        <div>
          <label className="label">{t.users.email} *</label>
          <input {...register('email', { required: true })} type="email" className="input" />
          {errors.email && <p className="text-red-500 text-xs mt-1">{t.users.emailRequired}</p>}
        </div>
        <div>
          <label className="label">{t.auth.password} *</label>
          <input {...register('password', { required: true, minLength: 8 })} type="password" className="input" />
          {errors.password && <p className="text-red-500 text-xs mt-1">{t.auth.passwordTooShort}</p>}
        </div>
        <div>
          <label className="label">{t.users.role} *</label>
          <select {...register('role', { required: true })} className="input">
            <option value="">{t.users.selectRole}</option>
            <option value="teacher">{t.roles.teacher}</option>
            <option value="Educator">{t.roles.Educator}</option>
            <option value="secretary">{t.roles.secretary}</option>
            <option value="admin">{t.roles.admin}</option>
          </select>
          {errors.role && <p className="text-red-500 text-xs mt-1">{t.users.roleRequired}</p>}
        </div>
        {selectedRole === 'Educator' && (
          <div className="space-y-3 p-3 bg-gray-50 rounded-lg">
            <label className="label mb-1">{t.users.homeroomClasses}</label>
            <div className="grid grid-cols-2 gap-2">
              {classes.map((c) => (
                <label key={c.id} className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" value={c.id} {...register('homeroom_class_ids')} className="rounded border-gray-300 text-primary-600" />
                  <span className="text-sm text-gray-700">{c.name}</span>
                </label>
              ))}
            </div>
          </div>
        )}
        <div>
          <label className="label">{t.users.phone}</label>
          <input {...register('phone')} type="tel" className="input" placeholder={t.users.phoneExample} />
        </div>
        <div className="flex gap-3 justify-end">
          <Button variant="secondary" type="button" onClick={handleClose}>{t.common.cancel}</Button>
          <Button type="submit" loading={submitting}>{t.users.create}</Button>
        </div>
      </form>
    </Modal>
  );
}
