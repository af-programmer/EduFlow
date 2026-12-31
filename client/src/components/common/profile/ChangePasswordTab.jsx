import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import Button from '../Button';
import t from '../../../locales/he';

export default function ChangePasswordTab({ saving, pwStep, setPwStep, setCurrentPw, onVerifyStep, onChangePassword }) {
  const { register: reg1, handleSubmit: hs1, reset: reset1 } = useForm();
  const { register: reg2, handleSubmit: hs2, watch, reset: reset2 } = useForm();
  const newPw = watch('newPassword', '');

  useEffect(() => {
    reset1();
    reset2();
  }, [pwStep, reset1, reset2]);

  if (pwStep === 1) {
    return (
      <form onSubmit={hs1(onVerifyStep)} className="space-y-4">
        <p className="text-sm text-gray-500">{t.profile.enterCurrentPassword}</p>
        <div>
          <label className="label">{t.profile.currentPassword}</label>
          <input
            {...reg1('currentPassword', { required: true })}
            type="password" className="input" autoComplete="current-password"
          />
        </div>
        <div className="flex justify-end">
          <Button type="submit" loading={saving}>{t.common.next}</Button>
        </div>
      </form>
    );
  }

  return (
    <form onSubmit={hs2(onChangePassword)} className="space-y-4" autoComplete="off">
      <p className="text-sm text-gray-500">{t.profile.chooseNewPassword}</p>
      <div>
        <label className="label">{t.profile.newPassword}</label>
        <input
          {...reg2('newPassword', { required: true, minLength: 8 })}
          type="password" className="input" autoComplete="new-password"
        />
      </div>
      <div>
        <label className="label">{t.profile.confirmPassword}</label>
        <input
          {...reg2('confirmPassword', { required: true, validate: (v) => v === newPw || t.profile.passwordsMismatch })}
          type="password" className="input" autoComplete="new-password"
        />
      </div>
      <div className="flex gap-3 justify-end">
        <Button variant="secondary" type="button" onClick={() => { setPwStep(1); setCurrentPw(''); }}>
          {t.common.back}
        </Button>
        <Button type="submit" loading={saving}>{t.profile.changePassword}</Button>
      </div>
    </form>
  );
}
