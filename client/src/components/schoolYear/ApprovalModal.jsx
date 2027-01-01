import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import Modal from '../common/Modal';
import Button from '../common/Button';
import { schoolYearsApi } from '../../api/schoolYearsApi';
import t from '../../locales/he';

const text = t.schoolYear;

// The manager confirms with a password and a code sent by email. onConfirm resolves to true on success.
export default function ApprovalModal({ isOpen, onClose, title, confirmLabel, onConfirm, children }) {
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [codeSent, setCodeSent] = useState(false);
  const [sendError, setSendError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!isOpen) { setPassword(''); setOtp(''); setCodeSent(false); setSendError(''); }
  }, [isOpen]);

  const sendCode = async () => {
    setBusy(true);
    setSendError('');
    try {
      await schoolYearsApi.sendCode();
      setCodeSent(true);
      toast.success(text.codeSent);
    } catch (err) {
      setSendError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const confirm = async (e) => {
    e.preventDefault();
    setBusy(true);
    const ok = await onConfirm({ password, otp });
    setBusy(false);
    if (ok) onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} size="sm">
      <form onSubmit={confirm} className="space-y-4">
        {children}
        <label className="block text-sm font-medium text-gray-700">{text.managerPassword}
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" className="input mt-1" />
        </label>
        <div className="flex items-end gap-2">
          <label className="block flex-1 text-sm font-medium text-gray-700">{text.code}
            <input value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))} dir="ltr" inputMode="numeric" maxLength={6}
              autoComplete="one-time-code" className="input mt-1 text-center tracking-widest font-mono" />
          </label>
          <Button type="button" variant="secondary" onClick={sendCode} disabled={busy}>{codeSent ? text.resendCode : text.sendCode}</Button>
        </div>
        {sendError
          ? <p role="alert" className="rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-800">{sendError}</p>
          : <p className="text-xs text-gray-500">{text.codeHint}</p>}
        <Button type="submit" variant="danger" className="w-full" disabled={busy || !password || otp.length !== 6}>{confirmLabel}</Button>
      </form>
    </Modal>
  );
}
