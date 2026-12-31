import { useState } from 'react';
import { classesStudentsApi } from '../../api/usersApi';
import toast from 'react-hot-toast';
import t from '../../locales/he';

export default function StudentForm({ classId, student, classes, onSave, onCancel }) {
  const [form, setForm] = useState({
    name:          student?.name          || '',
    id_number:     student?.id_number     || '',
    class_id:      student?.class_id      || classId || '',
    date_of_birth: student?.date_of_birth ? student.date_of_birth.split('T')[0] : '',
    phone_father:  student?.phone_father  || '',
    phone_mother:  student?.phone_mother  || '',
    phone_home:    student?.phone_home    || '',
    parent_email:  student?.parent_email  || '',
  });
  const [saving, setSaving] = useState(false);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.name.trim()) { toast.error(t.students.nameRequired); return; }
    if (!form.phone_father && !form.phone_mother && !form.phone_home) {
      toast.error(t.students.phoneRequired);
      return;
    }
    setSaving(true);
    const payload = Object.fromEntries(
      Object.entries(form).map(([k, v]) => [k, v === '' ? null : v])
    );
    try {
      if (student) {
        await classesStudentsApi.updateStudent(student.id, payload);
        toast.success(t.students.updated);
      } else {
        await classesStudentsApi.createStudent(payload);
        toast.success(t.students.added);
      }
      onSave();
    } catch (err) {
      toast.error(err.message || t.common.saveFailed);
    } finally { setSaving(false); }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label">{t.users.fullName} *</label>
          <input className="input" value={form.name} onChange={set('name')} />
        </div>
        <div>
          <label className="label">{t.students.idNumber}</label>
          <input className="input" value={form.id_number} onChange={set('id_number')} placeholder={t.students.idExample} />
        </div>
        {student && (
          <div>
            <label className="label">{t.students.number}</label>
            <input
              className="input bg-gray-50 text-gray-500 cursor-not-allowed"
              value={student.student_number || '—'}
              readOnly
              disabled
              title={t.students.numberLocked}
            />
          </div>
        )}
        <div>
          <label className="label">{t.classes.class} *</label>
          <select className="input" value={form.class_id} onChange={set('class_id')}>
            <option value="">{t.classes.select}</option>
            {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div>
          <label className="label">{t.students.birthDate}</label>
          <input type="date" className="input" value={form.date_of_birth} onChange={set('date_of_birth')} />
        </div>
        <div>
          <label className="label">{t.students.parentEmail}</label>
          <input type="email" className="input" value={form.parent_email} onChange={set('parent_email')} />
        </div>
        <div>
          <label className="label">{t.students.fatherPhone} <span className="text-gray-400 font-normal">{t.students.phoneRequiredHint}</span></label>
          <input type="tel" className="input" value={form.phone_father} onChange={set('phone_father')} placeholder="05x-xxxxxxx" />
        </div>
        <div>
          <label className="label">{t.students.motherPhone}</label>
          <input type="tel" className="input" value={form.phone_mother} onChange={set('phone_mother')} placeholder="05x-xxxxxxx" />
        </div>
        <div>
          <label className="label">{t.students.homePhone}</label>
          <input type="tel" className="input" value={form.phone_home} onChange={set('phone_home')} placeholder="0x-xxxxxxx" />
        </div>
      </div>
      <div className="flex gap-2 pt-2">
        <button type="submit" disabled={saving} className="btn-primary text-sm px-4 py-2">
          {saving ? t.common.saving : student ? t.common.update : t.students.add}
        </button>
        <button type="button" onClick={onCancel} className="btn-ghost text-sm px-4 py-2">{t.common.cancel}</button>
      </div>
    </form>
  );
}
