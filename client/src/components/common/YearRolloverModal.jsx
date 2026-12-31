import { useState, useEffect, useCallback } from 'react';
import Modal from './Modal';
import { rolloverApi } from '../../api/rolloverApi';
import { toast } from 'react-hot-toast';
import t from '../../locales/he';

const STEPS = { PREVIEW: 'preview', CONFIG: 'config', OTP: 'otp', DONE: 'done' };
const OTP_TTL = 5 * 60;

export default function YearRolloverModal({ isOpen, onClose }) {
  const [step, setStep] = useState(STEPS.PREVIEW);
  const [preview, setPreview] = useState(null);
  const [otp, setOtp] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(OTP_TTL);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [password, setPassword] = useState('');
  const [newClassCount, setNewClassCount] = useState(1);

  useEffect(() => {
    if (!isOpen) {
      setStep(STEPS.PREVIEW); setOtp('');
      setResult(null); setPassword(''); setNewClassCount(1);
      return;
    }
    setLoading(true);
    rolloverApi.getPreview()
      .then(res => setPreview(res.data.data))
      .catch(() => toast.error(t.rollover.previewFailed))
      .finally(() => setLoading(false));
  }, [isOpen]);

  useEffect(() => {
    if (step !== STEPS.OTP) return;
    setSecondsLeft(OTP_TTL);
    const interval = setInterval(() => {
      setSecondsLeft(s => {
        if (s <= 1) { clearInterval(interval); setStep(STEPS.CONFIG); toast.error(t.rollover.otpExpired); return 0; }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [step]);

  const handleRequestOtp = useCallback(async () => {
    if (!password) return toast.error(t.rollover.passwordRequired);
    setLoading(true);
    try {
      await rolloverApi.requestOtp();
      setStep(STEPS.OTP);
    } catch { toast.error(t.rollover.otpFailed); }
    finally { setLoading(false); }
  }, [password]);

  const handleExecute = useCallback(async () => {
    if (otp.length !== 6) return toast.error(t.rollover.otpRequired);
    setLoading(true);
    try {
      const newYearClasses = preview?.levels
        ? Object.fromEntries(preview.levels.map((l, i) => [l.id, i === 0 ? newClassCount : 0]))
        : {};
      const res = await rolloverApi.execute(otp, password, newYearClasses);
      setResult(res.data.data);
      setStep(STEPS.DONE);
    } catch (err) { toast.error(err.message || t.rollover.failed); }
    finally { setLoading(false); }
  }, [otp, password, newClassCount, preview]);

  const minutes = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const seconds = String(secondsLeft % 60).padStart(2, '0');

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="העלאת שנתון" size="sm">
      {loading && <p className="text-center text-gray-500 py-6">טוען...</p>}

      {/* Step 1: Preview */}
      {!loading && step === STEPS.PREVIEW && preview && (
        <div className="space-y-4">
          <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 text-sm text-amber-800">
            ⚠️ פעולה זו תקדם את כל התלמידים שנה קדימה ולא ניתן לבטלה.
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-blue-50 p-4 text-center">
              <p className="text-2xl font-bold text-blue-700">{preview.promoting}</p>
              <p className="text-sm text-blue-600 mt-1">תלמידים מתקדמים</p>
            </div>
            <div className="rounded-xl bg-green-50 p-4 text-center">
              <p className="text-2xl font-bold text-green-700">{preview.graduating}</p>
              <p className="text-sm text-green-600 mt-1">תלמידים מסיימים</p>
            </div>
          </div>
          <p className="text-xs text-gray-500 text-center">
            שנתון עליון: <span className="font-medium">{preview.topLevel?.label}</span>
          </p>
          <button onClick={() => setStep(STEPS.CONFIG)} className="btn-primary w-full">
            המשך להגדרות
          </button>
        </div>
      )}

      {/* Step 2: Config — password + new classes count */}
      {!loading && step === STEPS.CONFIG && (
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              כמה כיתות יהיו בשנתון הראשון (חדש)?
            </label>
            <input
              type="number"
              min={0}
              max={26}
              value={newClassCount}
              onChange={e => setNewClassCount(Number(e.target.value))}
              className="input w-full"
            />
            <p className="text-xs text-gray-400 mt-1">הכנס 0 אם לא רוצה ליצור כיתות חדשות</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              סיסמת מנהל לאישור
            </label>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              className="input w-full"
              placeholder="הכנס סיסמה"
              autoComplete="current-password"
            />
          </div>
          <button
            onClick={handleRequestOtp}
            disabled={!password}
            className="btn-primary w-full disabled:opacity-50"
          >
            צור קוד OTP
          </button>
        </div>
      )}

      {/* Step 3: OTP */}
      {!loading && step === STEPS.OTP && (
        <div className="space-y-4">
          <div className="rounded-xl bg-indigo-50 border border-indigo-200 p-4 text-center">
            <p className="text-sm font-medium text-indigo-700 mb-1">קוד נשלח למייל שלך</p>
            <p className="text-xs text-indigo-500">תקף עוד {minutes}:{seconds} דקות</p>
            <p className="text-xs text-indigo-400 mt-2">בדוק את תיבת הדואר שלך</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">הכנס את הקוד לאישור</label>
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={otp}
              onChange={e => setOtp(e.target.value.replace(/\D/g, ''))}
              className="input w-full text-center text-xl tracking-widest font-mono"
              placeholder="000000"
            />
          </div>
          <button
            onClick={handleExecute}
            disabled={otp.length !== 6}
            className="btn-danger w-full disabled:opacity-50"
          >
            אשר וקדם שנתון
          </button>
        </div>
      )}

      {/* Step 4: Done */}
      {step === STEPS.DONE && result && (
        <div className="space-y-4 text-center">
          <div className="text-5xl">🎉</div>
          <p className="text-lg font-semibold text-gray-900">העלאת השנתון הושלמה!</p>
          <p className="text-sm text-gray-500">
            שנת לימודים עודכנה ל-<span className="font-medium">{result.newAcademicYear}</span>
          </p>
          <button onClick={onClose} className="btn-primary w-full">סגור</button>
        </div>
      )}
    </Modal>
  );
}
